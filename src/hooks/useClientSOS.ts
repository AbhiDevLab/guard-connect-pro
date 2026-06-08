import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { getCall911Enabled } from '@/lib/sosPreferences';


interface LocationData {
  lat: number;
  lng: number;
  accuracy?: number;
}

interface SOSAlert {
  id: string;
  client_id: string;
  lat: number | null;
  lng: number | null;
  message: string | null;
  status: string;
  created_at: string;
  triggered_by: string;
  emergency_called: boolean;
}

const COUNTDOWN_SECONDS = 10;
const CANADA_EMERGENCY_NUMBER = '911';

export function useClientSOS(bookingId?: string) {
  const { user } = useAuth();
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
        toast.error('Could not get your location');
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

  // Initiate emergency call via tel: link AND Twilio calls to emergency contacts
  const initiateEmergencyCall = useCallback(async () => {
    // First, dial 911 directly on the device (if enabled in settings)
    const call911 = getCall911Enabled();
    if (call911) {
      window.location.href = `tel:${CANADA_EMERGENCY_NUMBER}`;
    } else {
      toast.info('911 auto-call is disabled', {
        description: 'Notifying emergency contacts only. You can re-enable 911 in Settings.',
      });
    }

    
    // Update SOS record that emergency was called
    if (sosIdRef.current) {
      // Using type assertion as new columns may not be in generated types yet
      supabase
        .from('sos_alerts')
        .update({ emergency_called: true } as any)
        .eq('id', sosIdRef.current)
        .then(({ error }) => {
          if (error) console.error('Error updating emergency_called:', error);
        });

      // Trigger Twilio calls to emergency contacts simultaneously
      try {
        console.log('Initiating Twilio emergency calls...');
        const { data, error } = await supabase.functions.invoke('twilio-emergency-calls', {
          body: {
            sos_id: sosIdRef.current,
            client_name: user?.email?.split('@')[0] || 'Client',
            location: location ? { lat: location.lat, lng: location.lng } : undefined,
            message: 'Emergency SOS triggered. Please respond immediately.',
          },
        });

        if (error) {
          console.error('Twilio emergency calls error:', error);
          toast.error('Emergency contacts call failed');
        } else {
          console.log('Twilio calls result:', data);
          if (data?.calls_made > 0 || data?.sms_sent > 0) {
            toast.success(`Calling ${data.calls_made} contact(s) + ${data.sms_sent} SMS sent`, {
              description: 'Your emergency contacts are being notified by phone and SMS with your location.',
              duration: 5000,
            });
          } else if (data?.calls_made === 0) {
            toast.warning('No emergency contacts configured', {
              description: 'Add emergency contacts in your profile settings.',
            });
          }
        }
      } catch (err) {
        console.error('Failed to trigger Twilio calls:', err);
      }
    }
  }, [user, location]);

  // Trigger smart siren devices
  const triggerSmartSiren = useCallback(async (sosId: string, action: 'start' | 'stop') => {
    try {
      console.log(`Triggering smart siren: ${action} for SOS ${sosId}`);
      const { data, error } = await supabase.functions.invoke('trigger-smart-siren', {
        body: {
          sos_id: sosId,
          client_id: user?.id,
          action,
        },
      });

      if (error) {
        console.error('Smart siren trigger error:', error);
        return;
      }

      if (data?.triggered > 0) {
        console.log(`Smart siren triggered: ${data.triggered} device(s)`);
        if (action === 'start') {
          toast.success('🔊 Smart siren activated!', {
            description: 'Your home alarm is sounding.',
            duration: 3000,
          });
        }
      }
    } catch (err) {
      console.error('Failed to trigger smart siren:', err);
    }
  }, [user]);

  // Start SOS with countdown
  const startSOS = useCallback(async (message?: string) => {
    if (!user) {
      toast.error('Please log in to use SOS');
      return null;
    }

    setSending(true);
    startLocationTracking();

    try {
      // Create SOS alert immediately
      // Using type assertion as new columns may not be in generated types yet
      const sosData = {
        client_id: user.id,
        booking_id: bookingId || null,
        lat: location?.lat || null,
        lng: location?.lng || null,
        message: message || 'Emergency! Client needs immediate assistance.',
        status: 'active',
        triggered_by: 'client',
        emergency_called: false,
        webhook_sent: false,
      };
      
      const { data, error } = await supabase
        .from('sos_alerts')
        .insert(sosData)
        .select()
        .single();

      if (error) throw error;

      setActiveSOS(data.id);
      sosIdRef.current = data.id;

      // Create alert for admins
      await supabase.from('alerts').insert({
        user_id: user.id,
        booking_id: bookingId || null,
        type: 'error',
        title: '🚨 CLIENT SOS EMERGENCY',
        message: message || 'A client has triggered an emergency SOS alert!',
      });

      toast.error('SOS Alert Triggered!', {
        description: 'Emergency countdown started. Call will be initiated in 10 seconds.',
        duration: 5000,
      });

      // Trigger smart siren immediately
      triggerSmartSiren(data.id, 'start');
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
  }, [user, bookingId, location, startLocationTracking, stopLocationTracking, initiateEmergencyCall, triggerSmartSiren]);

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

    // Stop smart siren
    if (activeSOS) {
      triggerSmartSiren(activeSOS, 'stop');
    }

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
  }, [activeSOS, stopLocationTracking, triggerSmartSiren]);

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

    // Stop smart siren
    triggerSmartSiren(activeSOS, 'stop');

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
  }, [activeSOS, stopLocationTracking, triggerSmartSiren]);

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
