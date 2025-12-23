import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { notifySOS } from '@/lib/pushNotifications';

export function useSOS(guardId: string | null, bookingId?: string) {
  const [sending, setSending] = useState(false);
  const [activeSOS, setActiveSOS] = useState<string | null>(null);

  const sendSOS = useCallback(async (message?: string) => {
    if (!guardId) {
      toast.error('Guard profile not found');
      return null;
    }

    setSending(true);

    try {
      // Get current location
      let lat: number | undefined;
      let lng: number | undefined;

      if ('geolocation' in navigator) {
        try {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 5000,
            });
          });
          lat = position.coords.latitude;
          lng = position.coords.longitude;
        } catch (e) {
          console.warn('Could not get location for SOS');
        }
      }

      // Create SOS alert
      const { data, error } = await supabase
        .from('sos_alerts')
        .insert({
          guard_id: guardId,
          booking_id: bookingId || null,
          lat,
          lng,
          message: message || 'Emergency! Guard needs immediate assistance.',
          status: 'active',
        })
        .select()
        .single();

      if (error) throw error;

      setActiveSOS(data.id);

      // Create alerts for client if booking exists
      if (bookingId) {
        const { data: booking } = await supabase
          .from('bookings')
          .select('client_id')
          .eq('id', bookingId)
          .single();

        if (booking) {
          await supabase.from('alerts').insert({
            user_id: booking.client_id,
            booking_id: bookingId,
            type: 'error',
            title: '🚨 SOS EMERGENCY ALERT',
            message: message || 'Your guard has triggered an emergency alert!',
          });

          // Send push notification to client
          const { data: guard } = await supabase
            .from('guards')
            .select('full_name')
            .eq('id', guardId)
            .single();

          await notifySOS(
            booking.client_id,
            guard?.full_name || 'Guard',
            lat && lng ? { lat, lng } : undefined
          );
        }
      }

      toast.error('SOS Alert Sent!', {
        description: 'Emergency services and supervisor have been notified.',
        duration: 10000,
      });

      return data;
    } catch (error) {
      console.error('Error sending SOS:', error);
      toast.error('Failed to send SOS alert');
      return null;
    } finally {
      setSending(false);
    }
  }, [guardId, bookingId]);

  const cancelSOS = useCallback(async () => {
    if (!activeSOS) return;

    const { error } = await supabase
      .from('sos_alerts')
      .update({
        status: 'resolved',
        resolved_at: new Date().toISOString(),
      })
      .eq('id', activeSOS);

    if (error) {
      toast.error('Failed to cancel SOS');
      return;
    }

    setActiveSOS(null);
    toast.success('SOS alert cancelled');
  }, [activeSOS]);

  return {
    sendSOS,
    cancelSOS,
    sending,
    activeSOS,
  };
}
