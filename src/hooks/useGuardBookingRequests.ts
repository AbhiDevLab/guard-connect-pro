import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface BookingRequest {
  id: string;
  client_id: string;
  guard_id: string | null;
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
  is_broadcast?: boolean; // Flag to identify broadcast vs direct requests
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

      // Fetch BOTH:
      // 1. Direct requests (guard_id = this guard AND status = 'requested')
      // 2. Open broadcast requests (guard_id IS NULL AND status = 'pending')
      
      // Query for direct requests assigned to this guard
      const { data: directRequests, error: directError } = await supabase
        .from('bookings')
        .select(`
          id,
          client_id,
          guard_id,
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

      if (directError) throw directError;

      // Query for open broadcast requests (available to all guards)
      const { data: broadcastRequests, error: broadcastError } = await supabase
        .from('bookings')
        .select(`
          id,
          client_id,
          guard_id,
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
        .is('guard_id', null)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (broadcastError) throw broadcastError;

      // Transform and combine data
      const transformedDirect: BookingRequest[] = (directRequests || []).map((booking: any) => ({
        ...booking,
        is_broadcast: false,
        client: booking.profiles ? {
          user_id: booking.profiles.user_id,
          full_name: booking.profiles.full_name,
          phone: booking.profiles.phone
        } : undefined
      }));

      const transformedBroadcast: BookingRequest[] = (broadcastRequests || []).map((booking: any) => ({
        ...booking,
        is_broadcast: true,
        client: booking.profiles ? {
          user_id: booking.profiles.user_id,
          full_name: booking.profiles.full_name,
          phone: booking.profiles.phone
        } : undefined
      }));

      // Combine: Direct requests first, then broadcast (sorted by created_at within each group)
      setRequests([...transformedDirect, ...transformedBroadcast]);
    } catch (err) {
      console.error('Error fetching booking requests:', err);
    } finally {
      setLoading(false);
    }
  }, [guardId]);

  const claimRequest = async (bookingId: string) => {
    if (!guardId) return { error: new Error('No guard ID') };

    try {
      setResponding(bookingId);

      // ATOMIC CLAIM: Only succeeds if guard_id is still null
      // This prevents race conditions where two guards click simultaneously
      const { data: updateData, error } = await supabase
        .from('bookings')
        .update({ 
          guard_id: guardId,
          status: 'awaiting_payment' 
        })
        .eq('id', bookingId)
        .is('guard_id', null) // Race-condition protection: only update if still unclaimed
        .eq('status', 'pending')
        .select()
        .single();

      if (error) {
        // If no rows updated, the job was already claimed
        if (error.code === 'PGRST116') {
          toast({
            title: "Already Claimed",
            description: "Another guard has already claimed this booking.",
            variant: "destructive"
          });
          await fetchRequests(); // Refresh to remove claimed booking
          return { error: new Error('Already claimed') };
        }
        throw error;
      }

      if (!updateData) {
        toast({
          title: "Already Claimed",
          description: "This booking was claimed by another guard.",
          variant: "destructive"
        });
        await fetchRequests();
        return { error: new Error('Already claimed') };
      }

      // Notify the client that a guard has claimed the booking
      const booking = requests.find(r => r.id === bookingId);
      if (booking) {
        await supabase.from('alerts').insert({
          user_id: booking.client_id,
          booking_id: bookingId,
          type: 'success',
          title: 'Guard Assigned - Payment Required',
          message: `A guard has accepted your ${booking.service_type} booking for ${booking.scheduled_date}. Please complete payment to confirm.`
        });

        try {
          await supabase.functions.invoke('send-push-notification', {
            body: {
              user_ids: [booking.client_id],
              payload: {
                title: '✅ Guard Found!',
                body: `Complete payment to confirm your booking for ${booking.scheduled_date}`,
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
        title: "Job Claimed! 🎉",
        description: "You've successfully claimed this booking. The client will be notified to complete payment."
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

  const acceptRequest = async (bookingId: string) => {
    if (!guardId) return { error: new Error('No guard ID') };

    try {
      setResponding(bookingId);

      // For direct requests (already has guard_id), just change status
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'awaiting_payment' })
        .eq('id', bookingId)
        .eq('guard_id', guardId);

      if (error) throw error;

      const booking = requests.find(r => r.id === bookingId);
      if (booking) {
        await supabase.from('alerts').insert({
          user_id: booking.client_id,
          booking_id: bookingId,
          type: 'warning',
          title: 'Guard Accepted - Payment Required',
          message: `Your guard has accepted your ${booking.service_type} booking for ${booking.scheduled_date}. Please complete payment to confirm.`
        });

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

      // Decline by removing guard assignment and setting to pending (for other guards to claim)
      const { error } = await supabase
        .from('bookings')
        .update({ 
          status: 'pending',
          guard_id: null 
        })
        .eq('id', bookingId)
        .eq('guard_id', guardId);

      if (error) throw error;

      const booking = requests.find(r => r.id === bookingId);
      if (booking) {
        await supabase.from('alerts').insert({
          user_id: booking.client_id,
          booking_id: bookingId,
          type: 'warning',
          title: 'Guard Unavailable',
          message: `The guard you requested is unavailable for your ${booking.service_type} booking. We're finding you another guard.`
        });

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

        // After declining, broadcast to all guards so they can claim it
        try {
          await supabase.functions.invoke('broadcast-booking-alert', {
            body: {
              bookingId: booking.id,
              serviceType: booking.service_type,
              locationAddress: booking.location_address,
              scheduledDate: booking.scheduled_date,
              startTime: booking.start_time,
              durationHours: booking.duration_hours,
              totalAmount: booking.total_amount,
              clientId: booking.client_id
            }
          });
        } catch (broadcastErr) {
          console.error('Broadcast notification failed:', broadcastErr);
        }
      }

      toast({
        title: "Booking Declined",
        description: "The booking is now available for other guards to claim."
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

    // Subscribe to ALL bookings changes to catch:
    // 1. New broadcast bookings (status = pending, guard_id = null)
    // 2. Direct requests to this guard
    // 3. Claimed bookings (to remove from list when another guard claims)
    const channel = supabase
      .channel('guard-booking-requests-broadcast')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings'
        },
        (payload) => {
          console.log('Booking change detected:', payload);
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
    claimRequest,
    refetch: fetchRequests
  };
}
