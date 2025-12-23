import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface FavoriteGuard {
  id: string;
  client_id: string;
  guard_id: string;
  created_at: string;
  guard?: {
    id: string;
    full_name: string;
    avatar_url: string | null;
    rating: number | null;
    hourly_rate: number | null;
    is_available: boolean | null;
  };
}

export function useFavoriteGuards() {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteGuard[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('favorite_guards')
      .select(`
        *,
        guard:guards(id, full_name, avatar_url, rating, hourly_rate, is_available)
      `)
      .eq('client_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching favorites:', error);
    } else {
      setFavorites(data as FavoriteGuard[]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const addFavorite = async (guardId: string) => {
    if (!user) return { error: 'Not authenticated' };

    const { data, error } = await supabase
      .from('favorite_guards')
      .insert({
        client_id: user.id,
        guard_id: guardId
      })
      .select(`
        *,
        guard:guards(id, full_name, avatar_url, rating, hourly_rate, is_available)
      `)
      .single();

    if (error) {
      if (error.code === '23505') {
        toast.error('Guard already in favorites');
      } else {
        toast.error('Failed to add to favorites');
      }
      return { error };
    }

    setFavorites(prev => [data as FavoriteGuard, ...prev]);
    toast.success('Added to favorites');
    return { data };
  };

  const removeFavorite = async (guardId: string) => {
    if (!user) return { error: 'Not authenticated' };

    const { error } = await supabase
      .from('favorite_guards')
      .delete()
      .eq('client_id', user.id)
      .eq('guard_id', guardId);

    if (error) {
      toast.error('Failed to remove from favorites');
      return { error };
    }

    setFavorites(prev => prev.filter(f => f.guard_id !== guardId));
    toast.success('Removed from favorites');
    return { data: true };
  };

  const isFavorite = (guardId: string) => {
    return favorites.some(f => f.guard_id === guardId);
  };

  const toggleFavorite = async (guardId: string) => {
    if (isFavorite(guardId)) {
      return removeFavorite(guardId);
    } else {
      return addFavorite(guardId);
    }
  };

  return {
    favorites,
    loading,
    addFavorite,
    removeFavorite,
    isFavorite,
    toggleFavorite,
    refetch: fetchFavorites
  };
}
