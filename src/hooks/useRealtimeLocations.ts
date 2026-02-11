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

/**
 * Fetches real-time guard locations.
 * If guardIds is provided, only those guards are tracked.
 * If guardIds is undefined/empty, ALL recent guard locations are fetched.
 */
export function useRealtimeLocations(guardIds?: string[]) {
  const { user } = useAuth();
  const [locations, setLocations] = useState<Map<string, GuardLocation>>(new Map());
  const [loading, setLoading] = useState(true);

  const fetchLocations = useCallback(async () => {
    if (!user) {
      setLocations(new Map());
      setLoading(false);
      return;
    }

    // Fetch recent locations (last 2 hours) for all or specific guards
    let query = supabase
      .from('guard_locations')
      .select('id, guard_id, lat, lng, recorded_at, booking_id')
      .gte('recorded_at', new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString())
      .order('recorded_at', { ascending: false });

    if (guardIds?.length) {
      query = query.in('guard_id', guardIds);
    }

    const { data, error } = await query;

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
    const foundGuardIds = Array.from(latestLocations.keys());
    if (foundGuardIds.length > 0) {
      const { data: guards } = await supabase
        .from('guards')
        .select('id, full_name, avatar_url, phone')
        .in('id', foundGuardIds);

      guards?.forEach(guard => {
        const location = latestLocations.get(guard.id);
        if (location) {
          latestLocations.set(guard.id, { ...location, guard });
        }
      });
    }

    setLocations(latestLocations);
    setLoading(false);
  }, [user, guardIds]);

  // Set up realtime subscription
  useEffect(() => {
    if (!user) return;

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
          
          // If filtering by guard IDs, skip irrelevant ones
          if (guardIds?.length && !guardIds.includes(newLocation.guard_id)) {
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
  }, [user, guardIds, fetchLocations]);

  return {
    locations: Array.from(locations.values()),
    loading,
    refetch: fetchLocations,
  };
}
