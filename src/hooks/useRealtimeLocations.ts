import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface GuardLocation {
  id: string;
  guard_id: string;
  lat: number;
  lng: number;
  recorded_at: string;
  booking_id: string | null;
  guard?: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    phone: string | null;
  };
}

export function useRealtimeLocations(bookingIds?: string[]) {
  const { user } = useAuth();
  const [locations, setLocations] = useState<Map<string, GuardLocation>>(new Map());
  const [loading, setLoading] = useState(true);

  // Fetch initial locations
  const fetchLocations = useCallback(async () => {
    if (!user || !bookingIds?.length) {
      setLoading(false);
      return;
    }

    // Get the latest location for each guard in these bookings
    const { data, error } = await supabase
      .from('guard_locations')
      .select(`
        id,
        guard_id,
        lat,
        lng,
        recorded_at,
        booking_id
      `)
      .in('booking_id', bookingIds)
      .order('recorded_at', { ascending: false });

    if (error) {
      console.error('Error fetching locations:', error);
      setLoading(false);
      return;
    }

    // Get unique latest locations per guard
    const latestLocations = new Map<string, GuardLocation>();
    data?.forEach(loc => {
      if (!latestLocations.has(loc.guard_id)) {
        latestLocations.set(loc.guard_id, loc);
      }
    });

    // Fetch guard details
    const guardIds = Array.from(latestLocations.keys());
    if (guardIds.length > 0) {
      const { data: guards } = await supabase
        .from('guards')
        .select('id, full_name, avatar_url, phone')
        .in('id', guardIds);

      guards?.forEach(guard => {
        const location = latestLocations.get(guard.id);
        if (location) {
          latestLocations.set(guard.id, { ...location, guard });
        }
      });
    }

    setLocations(latestLocations);
    setLoading(false);
  }, [user, bookingIds]);

  // Set up realtime subscription
  useEffect(() => {
    if (!user || !bookingIds?.length) return;

    fetchLocations();

    const channel = supabase
      .channel('guard-locations-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'guard_locations',
        },
        async (payload) => {
          const newLocation = payload.new as GuardLocation;
          
          // Only process if it's for one of our bookings
          if (!bookingIds.includes(newLocation.booking_id || '')) {
            return;
          }

          // Fetch guard details
          const { data: guard } = await supabase
            .from('guards')
            .select('id, full_name, avatar_url, phone')
            .eq('id', newLocation.guard_id)
            .single();

          setLocations(prev => {
            const updated = new Map(prev);
            updated.set(newLocation.guard_id, {
              ...newLocation,
              guard: guard || undefined,
            });
            return updated;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, bookingIds, fetchLocations]);

  return {
    locations: Array.from(locations.values()),
    loading,
    refetch: fetchLocations,
  };
}
