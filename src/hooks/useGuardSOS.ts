import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { notifySOS } from '@/lib/pushNotifications';
import { getCall911Enabled } from '@/lib/sosPreferences';


interface LocationData {
  lat: number;
  lng: number;
  accuracy?: number;
}

const COUNTDOWN_SECONDS = 10;
const CANADA_EMERGENCY_NUMBER = '911';

export function useGuardSOS(guardId: string | null, bookingId?: string) {
  const [sending, setSending] = useState(false);
  const [activeSOS, setActiveSOS] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [isTrackingLocation, setIsTrackingLocation] = useState(false);
  
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const sosIdRef = useRef<string | null>(null);

  // Start GPS tracking
  const startLocationTracking = useCallback(() => {
    if (!('geolocation' in navigator)) {
      toast.error('GPS not available on this device');
      return;
    }

    setIsTrackingLocation(true);

    // Get initial position
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        console.error('Error getting location:', error);
        toast.error('Could not get your location. Please enable GPS.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );

    // Watch position for real-time updates
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        setLocation(newLocation);
        
        // Update SOS alert with new location if active
        if (sosIdRef.current) {
          supabase
            .from('sos_alerts')
            .update({ lat: newLocation.lat, lng: newLocation.lng })
            .eq('id', sosIdRef.current)
            .then(({ error }) => {
              if (error) console.error('Error updating location:', error);
            });
        }
      },
      (error) => {
        console.error('Error watching location:', error);
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  }, []);

  // Stop GPS tracking
  const stopLocationTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTrackingLocation(false);
  }, []);

  // Initiate emergency call
  const initiateEmergencyCall = useCallback(async () => {
    // Dial 911 directly on the device (if enabled in settings)
    if (getCall911Enabled()) {
      window.location.href = `tel:${CANADA_EMERGENCY_NUMBER}`;
    } else {
      toast.info('911 auto-call is disabled in your settings.');
    }


    
    // Update SOS record that emergency was called
    if (sosIdRef.current) {
      supabase
        .from('sos_alerts')
        .update({ emergency_called: true } as any)
        .eq('id', sosIdRef.current)
        .then(({ error }) => {
          if (error) console.error('Error updating emergency_called:', error);
        });
    }
  }, []);

  // Start SOS with countdown
  const startSOS = useCallback(async (message?: string) => {
    if (!guardId) {
      toast.error('Guard profile not found');
      return null;
    }

    setSending(true);
    startLocationTracking();

    try {
      // Create SOS alert immediately
      const sosData = {
        guard_id: guardId,
        booking_id: bookingId || null,
        lat: location?.lat || null,
        lng: location?.lng || null,
        message: message || 'Emergency! Guard needs immediate assistance.',
        status: 'active',
        triggered_by: 'guard',
        emergency_called: false,
      };
      
      const { data, error } = await supabase
        .from('sos_alerts')
        .insert(sosData)
        .select()
        .single();

      if (error) throw error;

      setActiveSOS(data.id);
      sosIdRef.current = data.id;

      // Get guard name for notifications
      const { data: guard } = await supabase
        .from('guards')
        .select('full_name')
        .eq('id', guardId)
        .single();

      // Notify client if booking exists
      if (bookingId) {
        const { data: booking } = await supabase
          .from('bookings')
          .select('client_id')
          .eq('id', bookingId)
          .single();

        if (booking) {
          // Create alert for client
          await supabase.from('alerts').insert({
            user_id: booking.client_id,
            booking_id: bookingId,
            type: 'error',
            title: '🚨 GUARD SOS EMERGENCY',
            message: `${guard?.full_name || 'Your guard'} has triggered an emergency alert!`,
          });

          // Send push notification to client
          await notifySOS(
            booking.client_id,
            guard?.full_name || 'Guard',
            location ? { lat: location.lat, lng: location.lng } : undefined
          );
        }
      }

      // Notify all admins
      const { data: admins } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');

      if (admins && admins.length > 0) {
        const adminAlerts = admins.map(admin => ({
          user_id: admin.user_id,
          booking_id: bookingId || null,
          type: 'error' as const,
          title: '🚨 GUARD SOS EMERGENCY',
          message: `${guard?.full_name || 'A guard'} has triggered an emergency alert! Location: ${location ? `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}` : 'Unknown'}`,
        }));

        await supabase.from('alerts').insert(adminAlerts);

        // Send push notifications to all admins
        for (const admin of admins) {
          await notifySOS(
            admin.user_id,
            guard?.full_name || 'Guard',
            location ? { lat: location.lat, lng: location.lng } : undefined
          );
        }
      }

      toast.error('SOS Alert Triggered!', {
        description: 'Emergency countdown started. Your selected emergency response will begin in 10 seconds.',
        duration: 5000,
      });

      // Start countdown
      setCountdown(COUNTDOWN_SECONDS);
      
      countdownRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null || prev <= 1) {
            // Countdown finished - initiate emergency call
            if (countdownRef.current) {
              clearInterval(countdownRef.current);
              countdownRef.current = null;
            }
            initiateEmergencyCall();
            return null;
          }
          return prev - 1;
        });
      }, 1000);

      return data;
    } catch (error) {
      console.error('Error sending SOS:', error);
      toast.error('Failed to send SOS alert');
      stopLocationTracking();
      return null;
    } finally {
      setSending(false);
    }
  }, [guardId, bookingId, location, startLocationTracking, stopLocationTracking, initiateEmergencyCall]);

  // Call now - skip countdown and call immediately
  const callNow = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdown(null);
    initiateEmergencyCall();
  }, [initiateEmergencyCall]);

  // Cancel SOS and countdown
  const cancelSOS = useCallback(async () => {
    // Clear countdown
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdown(null);

    // Stop location tracking
    stopLocationTracking();

    // Update SOS record as cancelled
    if (activeSOS) {
      const { error } = await supabase
        .from('sos_alerts')
        .update({
          status: 'cancelled',
          resolved_at: new Date().toISOString(),
        })
        .eq('id', activeSOS);

      if (error) {
        toast.error('Failed to cancel SOS');
        return;
      }
    }

    setActiveSOS(null);
    sosIdRef.current = null;
    toast.success('SOS alert cancelled');
  }, [activeSOS, stopLocationTracking]);

  // Resolve SOS (after help received)
  const resolveSOS = useCallback(async () => {
    if (!activeSOS) return;

    // Clear countdown if still running
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdown(null);

    // Stop location tracking
    stopLocationTracking();

    const { error } = await supabase
      .from('sos_alerts')
      .update({
        status: 'resolved',
        resolved_at: new Date().toISOString(),
      })
      .eq('id', activeSOS);

    if (error) {
      toast.error('Failed to resolve SOS');
      return;
    }

    setActiveSOS(null);
    sosIdRef.current = null;
    toast.success('SOS alert resolved. Stay safe!');
  }, [activeSOS, stopLocationTracking]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return {
    startSOS,
    cancelSOS,
    resolveSOS,
    callNow,
    sending,
    activeSOS,
    countdown,
    location,
    isTrackingLocation,
    COUNTDOWN_SECONDS,
  };
}
