import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Guard {
  id: string;
  user_id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  is_available: boolean;
  current_lat: number | null;
  current_lng: number | null;
  hourly_rate: number;
  rating: number;
  total_shifts: number;
}

export function useGuards() {
  const [guards, setGuards] = useState<Guard[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchGuards = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('guards')
        .select('*')
        .eq('is_available', true)
        .order('rating', { ascending: false });

      if (error) throw error;
      setGuards(data as Guard[] || []);
    } catch (err) {
      console.error('Error fetching guards:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuards();
  }, []);

  // Real-time subscription for guard location updates
  useEffect(() => {
    const channel = supabase
      .channel('guards-locations')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'guards'
        },
        () => {
          fetchGuards();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    guards,
    loading,
    refetch: fetchGuards
  };
}