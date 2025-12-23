import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface GuardReview {
  id: string;
  booking_id: string;
  guard_id: string;
  client_id: string;
  rating: number;
  review_text: string | null;
  professionalism_rating: number | null;
  punctuality_rating: number | null;
  communication_rating: number | null;
  created_at: string;
  updated_at: string;
  guard?: {
    full_name: string;
    avatar_url: string | null;
  };
}

export interface CreateReviewData {
  booking_id: string;
  guard_id: string;
  rating: number;
  review_text?: string;
  professionalism_rating?: number;
  punctuality_rating?: number;
  communication_rating?: number;
}

export function useGuardReviews(guardId?: string) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<GuardReview[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = useCallback(async () => {
    let query = supabase
      .from('guard_reviews')
      .select(`
        *,
        guard:guards(full_name, avatar_url)
      `)
      .order('created_at', { ascending: false });

    if (guardId) {
      query = query.eq('guard_id', guardId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching reviews:', error);
    } else {
      setReviews(data as GuardReview[]);
    }
    setLoading(false);
  }, [guardId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const createReview = async (data: CreateReviewData) => {
    if (!user) return { error: 'Not authenticated' };

    const { data: newReview, error } = await supabase
      .from('guard_reviews')
      .insert({
        ...data,
        client_id: user.id
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        toast.error('You have already reviewed this booking');
      } else {
        toast.error('Failed to submit review');
      }
      return { error };
    }

    setReviews(prev => [newReview as GuardReview, ...prev]);
    toast.success('Review submitted successfully');
    return { data: newReview };
  };

  const updateReview = async (reviewId: string, updates: Partial<CreateReviewData>) => {
    const { error } = await supabase
      .from('guard_reviews')
      .update(updates)
      .eq('id', reviewId);

    if (error) {
      toast.error('Failed to update review');
      return { error };
    }

    await fetchReviews();
    toast.success('Review updated');
    return { data: true };
  };

  const checkCanReview = async (bookingId: string) => {
    // Check if review already exists for this booking
    const { data, error } = await supabase
      .from('guard_reviews')
      .select('id')
      .eq('booking_id', bookingId)
      .maybeSingle();

    if (error) return { canReview: false, error };
    return { canReview: !data, existingReviewId: data?.id };
  };

  const hasReviewedBooking = (bookingId: string) => {
    return reviews.some(r => r.booking_id === bookingId);
  };

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return {
    reviews,
    loading,
    createReview,
    updateReview,
    checkCanReview,
    hasReviewedBooking,
    averageRating,
    refetch: fetchReviews
  };
}
