import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { notifyBookingUpdate } from '@/lib/pushNotifications';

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
  guard_id?: string; // Preferred guard to request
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

      // Determine initial status based on whether a guard is selected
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
        message: `Your ${bookingData.service_type} security booking has been created for ${bookingData.scheduled_date}.${bookingData.guard_id ? ' Waiting for guard to accept.' : ''}`
      });

      // If a guard is assigned, notify the guard
      if (bookingData.guard_id) {
        // Get the guard's user_id to create an alert for them
        const { data: guardData } = await supabase
          .from('guards')
          .select('user_id, full_name')
          .eq('id', bookingData.guard_id)
          .single();

        if (guardData) {
          // Create an alert for the guard
          await supabase.from('alerts').insert({
            user_id: guardData.user_id,
            booking_id: data.id,
            type: 'warning',
            title: 'New Booking Request',
            message: `You have a new ${bookingData.service_type} booking request for ${bookingData.scheduled_date} at ${bookingData.start_time}. Please accept or decline.`
          });

          // Also try to send push notification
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
            console.log('Push notification failed (guard may not have notifications enabled):', pushErr);
          }
        }
      }

      toast({
        title: "Booking Created!",
        description: bookingData.guard_id 
          ? "Your booking request has been sent to the guard. They will confirm shortly."
          : "Your guard booking has been submitted successfully."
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