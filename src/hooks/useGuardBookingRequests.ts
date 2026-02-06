import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface BookingRequest {
  id: string;
  client_id: string;
  service_type: 'event' | 'residential' | 'commercial' | 'personal';
  status: 'requested' | 'pending' | 'awaiting_payment' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  location_address: string;
  location_lat: number | null;
  location_lng: number | null;
  scheduled_date: string;
  start_time: string;
  duration_hours: number;
  num_guards: number;
  total_amount: number | null;
  notes: string | null;
  created_at: string;
  client?: {
    user_id: string;
    full_name: string | null;
    phone: string | null;
  };
}

export function useGuardBookingRequests(guardId: string | null) {
  const { toast } = useToast();
  const [requests, setRequests] = useState<BookingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    if (!guardId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          client_id,
          service_type,
          status,
          location_address,
          location_lat,
          location_lng,
          scheduled_date,
          start_time,
          duration_hours,
          num_guards,
          total_amount,
          notes,
          created_at,
          profiles!bookings_client_id_fkey(user_id, full_name, phone)
        `)
        .eq('guard_id', guardId)
        .eq('status', 'requested')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform data to match BookingRequest interface
      const transformedData: BookingRequest[] = (data || []).map((booking: any) => ({
        ...booking,
        client: booking.profiles ? {
          user_id: booking.profiles.user_id,
          full_name: booking.profiles.full_name,
          phone: booking.profiles.phone
        } : undefined
      }));

      setRequests(transformedData);
    } catch (err) {
      console.error('Error fetching booking requests:', err);
    } finally {
      setLoading(false);
    }
  }, [guardId]);

  const acceptRequest = async (bookingId: string) => {
    if (!guardId) return { error: new Error('No guard ID') };

    try {
      setResponding(bookingId);

      // Set to awaiting_payment - client must pay before booking is confirmed
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'awaiting_payment' })
        .eq('id', bookingId)
        .eq('guard_id', guardId);

      if (error) throw error;

      // Get booking details for notification
      const booking = requests.find(r => r.id === bookingId);
      if (booking) {
        // Notify the client that they need to pay
        await supabase.from('alerts').insert({
          user_id: booking.client_id,
          booking_id: bookingId,
          type: 'warning',
          title: 'Guard Accepted - Payment Required',
          message: `Your guard has accepted your ${booking.service_type} booking for ${booking.scheduled_date}. Please complete payment to confirm.`
        });

        // Try push notification
        try {
          await supabase.functions.invoke('send-push-notification', {
            body: {
              user_ids: [booking.client_id],
              payload: {
                title: '💳 Payment Required',
                body: `Guard accepted! Complete payment to confirm your booking for ${booking.scheduled_date}`,
                tag: 'payment-required',
                data: { bookingId, type: 'payment_required' }
              }
            }
          });
        } catch (pushErr) {
          console.log('Push notification failed:', pushErr);
        }
      }

      toast({
        title: "Booking Accepted",
        description: "You have accepted the booking. The client will be notified to complete payment."
      });

      await fetchRequests();
      return { error: null };
    } catch (err) {
      toast({
        title: "Error",
        description: (err as Error).message,
        variant: "destructive"
      });
      return { error: err as Error };
    } finally {
      setResponding(null);
    }
  };

  const declineRequest = async (bookingId: string) => {
    if (!guardId) return { error: new Error('No guard ID') };

    try {
      setResponding(bookingId);

      // Decline by removing guard assignment and setting to pending (for other guards to pick up)
      const { error } = await supabase
        .from('bookings')
        .update({ 
          status: 'pending',
          guard_id: null 
        })
        .eq('id', bookingId)
        .eq('guard_id', guardId);

      if (error) throw error;

      // Get booking details for notification
      const booking = requests.find(r => r.id === bookingId);
      if (booking) {
        // Notify the client
        await supabase.from('alerts').insert({
          user_id: booking.client_id,
          booking_id: bookingId,
          type: 'warning',
          title: 'Guard Unavailable',
          message: `The guard you requested is unavailable for your ${booking.service_type} booking. We're finding you another guard.`
        });

        // Try push notification
        try {
          await supabase.functions.invoke('send-push-notification', {
            body: {
              user_ids: [booking.client_id],
              payload: {
                title: '⚠️ Guard Unavailable',
                body: `We're finding another guard for your booking on ${booking.scheduled_date}`,
                tag: 'booking-declined',
                data: { bookingId, type: 'booking_declined' }
              }
            }
          });
        } catch (pushErr) {
          console.log('Push notification failed:', pushErr);
        }
      }

      toast({
        title: "Booking Declined",
        description: "The booking has been declined and returned to the queue."
      });

      await fetchRequests();
      return { error: null };
    } catch (err) {
      toast({
        title: "Error",
        description: (err as Error).message,
        variant: "destructive"
      });
      return { error: err as Error };
    } finally {
      setResponding(null);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  // Real-time subscription for booking updates
  useEffect(() => {
    if (!guardId) return;

    const channel = supabase
      .channel('guard-booking-requests')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
          filter: `guard_id=eq.${guardId}`
        },
        () => {
          fetchRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [guardId, fetchRequests]);

  return {
    requests,
    loading,
    responding,
    acceptRequest,
    declineRequest,
    refetch: fetchRequests
  };
}
