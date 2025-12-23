import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface GuardAvailability {
  id: string;
  guard_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface AvailabilitySlot {
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function useGuardAvailability(guardId?: string) {
  const [availability, setAvailability] = useState<GuardAvailability[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAvailability = useCallback(async () => {
    if (!guardId) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('guard_availability')
      .select('*')
      .eq('guard_id', guardId)
      .order('day_of_week');

    if (error) {
      console.error('Error fetching availability:', error);
    } else {
      setAvailability(data as GuardAvailability[]);
    }
    setLoading(false);
  }, [guardId]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  const setDayAvailability = async (slot: AvailabilitySlot) => {
    if (!guardId) return { error: 'No guard ID' };

    // Upsert the availability
    const { data, error } = await supabase
      .from('guard_availability')
      .upsert({
        guard_id: guardId,
        day_of_week: slot.day_of_week,
        start_time: slot.start_time,
        end_time: slot.end_time,
        is_available: slot.is_available
      }, { 
        onConflict: 'guard_id,day_of_week'
      })
      .select()
      .single();

    if (error) {
      toast.error(`Failed to update ${DAYS[slot.day_of_week]}`);
      return { error };
    }

    await fetchAvailability();
    toast.success(`${DAYS[slot.day_of_week]} updated`);
    return { data };
  };

  const initializeDefaultAvailability = async () => {
    if (!guardId) return { error: 'No guard ID' };

    // Create default weekday availability (Mon-Fri, 9am-5pm)
    const defaultSlots = [1, 2, 3, 4, 5].map(day => ({
      guard_id: guardId,
      day_of_week: day,
      start_time: '09:00',
      end_time: '17:00',
      is_available: true
    }));

    const { error } = await supabase
      .from('guard_availability')
      .upsert(defaultSlots, { 
        onConflict: 'guard_id,day_of_week'
      });

    if (error) {
      toast.error('Failed to initialize availability');
      return { error };
    }

    await fetchAvailability();
    toast.success('Default availability set');
    return { data: true };
  };

  const getAvailabilityForDay = (dayOfWeek: number) => {
    return availability.find(a => a.day_of_week === dayOfWeek);
  };

  return {
    availability,
    loading,
    setDayAvailability,
    initializeDefaultAvailability,
    getAvailabilityForDay,
    refetch: fetchAvailability,
    DAYS
  };
}
