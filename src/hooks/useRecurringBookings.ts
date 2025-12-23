import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type RecurrenceFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';

export interface RecurringBooking {
  id: string;
  client_id: string;
  service_type: 'event' | 'residential' | 'commercial' | 'personal';
  location_address: string;
  location_lat: number | null;
  location_lng: number | null;
  preferred_guard_id: string | null;
  start_time: string;
  duration_hours: number;
  num_guards: number;
  frequency: RecurrenceFrequency;
  start_date: string;
  end_date: string | null;
  next_booking_date: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  preferred_guard?: {
    full_name: string;
    avatar_url: string | null;
  };
}

export interface CreateRecurringBookingData {
  service_type: RecurringBooking['service_type'];
  location_address: string;
  start_time: string;
  duration_hours: number;
  num_guards?: number;
  frequency: RecurrenceFrequency;
  start_date: string;
  end_date?: string;
  preferred_guard_id?: string;
  notes?: string;
}

export function useRecurringBookings() {
  const { user } = useAuth();
  const [recurringBookings, setRecurringBookings] = useState<RecurringBooking[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecurringBookings = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('recurring_bookings')
      .select(`
        *,
        preferred_guard:guards(full_name, avatar_url)
      `)
      .eq('client_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching recurring bookings:', error);
    } else {
      setRecurringBookings(data as RecurringBooking[]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchRecurringBookings();
  }, [fetchRecurringBookings]);

  const calculateNextDate = (startDate: string, frequency: RecurrenceFrequency): string => {
    const date = new Date(startDate);
    const today = new Date();
    
    while (date <= today) {
      switch (frequency) {
        case 'daily':
          date.setDate(date.getDate() + 1);
          break;
        case 'weekly':
          date.setDate(date.getDate() + 7);
          break;
        case 'biweekly':
          date.setDate(date.getDate() + 14);
          break;
        case 'monthly':
          date.setMonth(date.getMonth() + 1);
          break;
      }
    }
    
    return date.toISOString().split('T')[0];
  };

  const createRecurringBooking = async (data: CreateRecurringBookingData) => {
    if (!user) return { error: 'Not authenticated' };

    const nextDate = calculateNextDate(data.start_date, data.frequency);

    const { data: newRecurring, error } = await supabase
      .from('recurring_bookings')
      .insert({
        client_id: user.id,
        ...data,
        next_booking_date: nextDate,
        is_active: true
      })
      .select(`
        *,
        preferred_guard:guards(full_name, avatar_url)
      `)
      .single();

    if (error) {
      toast.error('Failed to create recurring booking');
      return { error };
    }

    setRecurringBookings(prev => [newRecurring as RecurringBooking, ...prev]);
    toast.success('Recurring booking created');
    return { data: newRecurring };
  };

  const updateRecurringBooking = async (id: string, updates: Partial<CreateRecurringBookingData>) => {
    const { error } = await supabase
      .from('recurring_bookings')
      .update(updates)
      .eq('id', id);

    if (error) {
      toast.error('Failed to update recurring booking');
      return { error };
    }

    await fetchRecurringBookings();
    toast.success('Recurring booking updated');
    return { data: true };
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from('recurring_bookings')
      .update({ is_active: isActive })
      .eq('id', id);

    if (error) {
      toast.error('Failed to update status');
      return { error };
    }

    setRecurringBookings(prev =>
      prev.map(rb => rb.id === id ? { ...rb, is_active: isActive } : rb)
    );
    toast.success(isActive ? 'Recurring booking activated' : 'Recurring booking paused');
    return { data: true };
  };

  const deleteRecurringBooking = async (id: string) => {
    const { error } = await supabase
      .from('recurring_bookings')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to delete recurring booking');
      return { error };
    }

    setRecurringBookings(prev => prev.filter(rb => rb.id !== id));
    toast.success('Recurring booking deleted');
    return { data: true };
  };

  return {
    recurringBookings,
    loading,
    createRecurringBooking,
    updateRecurringBooking,
    toggleActive,
    deleteRecurringBooking,
    refetch: fetchRecurringBookings
  };
}
