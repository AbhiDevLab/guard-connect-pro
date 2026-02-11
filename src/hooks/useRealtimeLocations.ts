import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface GuardLocation {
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

const STALE_THRESHOLD_MS = 2 * 60 * 1000; // 2 minutes

/**
 * Fetches real-time guard locations.
 * If guardIds is provided, only those guards are tracked.
 * If guardIds is undefined/empty, ALL recent guard locations are fetched.
 * Guards whose last update exceeds STALE_THRESHOLD_MS are reported as stale.
 */
export function useRealtimeLocations(guardIds?: string[]) {
  const { user } = useAuth();
  const [locations, setLocations] = useState<Map<string, GuardLocation>>(new Map());
  const [staleGuardIds, setStaleGuardIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const locationsRef = useRef<Map<string, GuardLocation>>(new Map());

  // Keep ref in sync
  useEffect(() => {
    locationsRef.current = locations;
  }, [locations]);

  const fetchLocations = useCallback(async () => {
    if (!user) {
      setLocations(new Map());
      setLoading(false);
      return;
    }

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

    const latestLocations = new Map<string, GuardLocation>();
    data?.forEach(loc => {
      if (!latestLocations.has(loc.guard_id)) {
        latestLocations.set(loc.guard_id, loc);
      }
    });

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

  // Periodically check for stale locations (every 15s)
  useEffect(() => {
    const checkStale = () => {
      const now = Date.now();
      const newStale = new Set<string>();
      locationsRef.current.forEach((loc, guardId) => {
        const age = now - new Date(loc.recorded_at).getTime();
        if (age > STALE_THRESHOLD_MS) {
          newStale.add(guardId);
        }
      });
      setStaleGuardIds(prev => {
        // Only update if changed
        if (prev.size !== newStale.size || [...newStale].some(id => !prev.has(id))) {
          return newStale;
        }
        return prev;
      });
    };

    checkStale();
    const interval = setInterval(checkStale, 15_000);
    return () => clearInterval(interval);
  }, [locations]);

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
          
          if (guardIds?.length && !guardIds.includes(newLocation.guard_id)) {
            return;
          }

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

          // Guard just sent a location, remove from stale
          setStaleGuardIds(prev => {
            if (prev.has(newLocation.guard_id)) {
              const next = new Set(prev);
              next.delete(newLocation.guard_id);
              return next;
            }
            return prev;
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
    staleGuardIds,
    loading,
    refetch: fetchLocations,
  };
}
