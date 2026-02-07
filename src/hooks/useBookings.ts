import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface Booking {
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
  payment_status: string;
  payment_intent_id: string | null;
  created_at: string;
  updated_at: string;
  guard?: {
    id: string;
    full_name: string;
    phone: string | null;
    avatar_url: string | null;
    rating: number;
    current_lat: number | null;
    current_lng: number | null;
  };
}

export interface CreateBookingData {
  service_type: 'event' | 'residential' | 'commercial' | 'personal';
  location_address: string;
  scheduled_date: string;
  start_time: string;
  duration_hours: number;
  num_guards: number;
  notes?: string;
  guard_id?: string; // Optional: for direct requests to specific guard
}

export function useBookings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchBookings = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          guard:guards(id, full_name, phone, avatar_url, rating, current_lat, current_lng)
        `)
        .eq('client_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBookings(data as Booking[] || []);
    } catch (err) {
      setError(err as Error);
      console.error('Error fetching bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const createBooking = async (bookingData: CreateBookingData) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const totalAmount = bookingData.duration_hours * bookingData.num_guards * 35; // $35/hour/guard

      // All bookings start as 'pending' for broadcast to all guards
      // Unless a specific guard is requested (then use 'requested')
      const initialStatus = bookingData.guard_id ? 'requested' : 'pending';

      const { data, error } = await supabase
        .from('bookings')
        .insert({
          client_id: user.id,
          guard_id: bookingData.guard_id || null,
          service_type: bookingData.service_type,
          location_address: bookingData.location_address,
          scheduled_date: bookingData.scheduled_date,
          start_time: bookingData.start_time,
          duration_hours: bookingData.duration_hours,
          num_guards: bookingData.num_guards,
          total_amount: totalAmount,
          notes: bookingData.notes || null,
          status: initialStatus,
          payment_status: 'unpaid'
        })
        .select()
        .single();

      if (error) throw error;

      // Create alert for the client
      await supabase.from('alerts').insert({
        user_id: user.id,
        booking_id: data.id,
        type: 'info',
        title: 'Booking Created',
        message: bookingData.guard_id 
          ? `Your ${bookingData.service_type} security booking has been sent to the requested guard.`
          : `Your ${bookingData.service_type} security booking is now available to all guards. You'll be notified when a guard accepts.`
      });

      // If a specific guard is requested, notify only that guard
      if (bookingData.guard_id) {
        const { data: guardData } = await supabase
          .from('guards')
          .select('user_id, full_name')
          .eq('id', bookingData.guard_id)
          .single();

        if (guardData) {
          await supabase.from('alerts').insert({
            user_id: guardData.user_id,
            booking_id: data.id,
            type: 'warning',
            title: 'New Booking Request',
            message: `You have a new ${bookingData.service_type} booking request for ${bookingData.scheduled_date} at ${bookingData.start_time}. Please accept or decline.`
          });

          try {
            await supabase.functions.invoke('send-push-notification', {
              body: {
                user_ids: [guardData.user_id],
                payload: {
                  title: '📋 New Booking Request',
                  body: `${bookingData.service_type} security for ${bookingData.scheduled_date} - Tap to respond`,
                  tag: 'booking-request',
                  data: { bookingId: data.id, type: 'booking_request' }
                }
              }
            });
          } catch (pushErr) {
            console.log('Push notification failed:', pushErr);
          }
        }
      } else {
        // BROADCAST: Notify ALL guards about the new booking
        try {
          await supabase.functions.invoke('broadcast-booking-alert', {
            body: {
              bookingId: data.id,
              serviceType: bookingData.service_type,
              locationAddress: bookingData.location_address,
              scheduledDate: bookingData.scheduled_date,
              startTime: bookingData.start_time,
              durationHours: bookingData.duration_hours,
              totalAmount: totalAmount,
              clientId: user.id
            }
          });
          console.log('Broadcast notification sent to all guards');
        } catch (broadcastErr) {
          console.error('Broadcast notification failed:', broadcastErr);
        }
      }

      toast({
        title: "Booking Created!",
        description: bookingData.guard_id 
          ? "Your booking request has been sent to the guard."
          : "Your booking is now available to all guards. First to accept will be assigned!"
      });

      await fetchBookings();
      return { data, error: null };
    } catch (err) {
      toast({
        title: "Booking Failed",
        description: (err as Error).message,
        variant: "destructive"
      });
      return { data: null, error: err as Error };
    }
  };

  const cancelBooking = async (bookingId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingId)
        .eq('client_id', user.id);

      if (error) throw error;

      toast({
        title: "Booking Cancelled",
        description: "Your booking has been cancelled."
      });

      await fetchBookings();
    } catch (err) {
      toast({
        title: "Error",
        description: (err as Error).message,
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  // Real-time subscription for booking updates
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('bookings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
          filter: `client_id=eq.${user.id}`
        },
        () => {
          fetchBookings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const activeBookings = bookings.filter(b => 
    ['requested', 'pending', 'awaiting_payment', 'confirmed', 'in_progress'].includes(b.status)
  );
  
  const awaitingPaymentBookings = bookings.filter(b => b.status === 'awaiting_payment');
  
  const completedBookings = bookings.filter(b => 
    ['completed', 'cancelled'].includes(b.status)
  );

  return {
    bookings,
    activeBookings,
    awaitingPaymentBookings,
    completedBookings,
    loading,
    error,
    createBooking,
    cancelBooking,
    refetch: fetchBookings
  };
}
