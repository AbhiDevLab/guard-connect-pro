import { useState } from "react";
import { motion } from "framer-motion";
import { Star, MessageSquare, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useGuardReviews, CreateReviewData } from "@/hooks/useGuardReviews";

interface ReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string;
  guardId: string;
  guardName: string;
  onSuccess?: () => void;
}

function StarRating({ 
  value, 
  onChange, 
  size = 'md' 
}: { 
  value: number; 
  onChange: (v: number) => void;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [hovered, setHovered] = useState(0);
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-7 h-7',
    lg: 'w-9 h-9'
  };

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className="focus:outline-none transition-transform hover:scale-110"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
        >
          <Star
            className={`${sizeClasses[size]} transition-colors ${
              star <= (hovered || value)
                ? 'text-yellow-500 fill-yellow-500'
                : 'text-muted-foreground'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export function ReviewDialog({ 
  open, 
  onOpenChange, 
  bookingId, 
  guardId, 
  guardName,
  onSuccess 
}: ReviewDialogProps) {
  const { createReview } = useGuardReviews();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    rating: 5,
    review_text: '',
    professionalism_rating: 5,
    punctuality_rating: 5,
    communication_rating: 5
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.rating === 0) return;

    setSaving(true);
    const { error } = await createReview({
      booking_id: bookingId,
      guard_id: guardId,
      ...formData
    });
    setSaving(false);

    if (!error) {
      onOpenChange(false);
      onSuccess?.();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            Review {guardName}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Overall Rating */}
          <div className="text-center">
            <Label className="text-base mb-3 block">Overall Rating</Label>
            <StarRating 
              value={formData.rating} 
              onChange={(v) => setFormData({ ...formData, rating: v })}
              size="lg"
            />
          </div>

          {/* Category Ratings */}
          <div className="grid grid-cols-1 gap-4">
            <div className="flex items-center justify-between">
              <Label>Professionalism</Label>
              <StarRating 
                value={formData.professionalism_rating} 
                onChange={(v) => setFormData({ ...formData, professionalism_rating: v })}
                size="sm"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Punctuality</Label>
              <StarRating 
                value={formData.punctuality_rating} 
                onChange={(v) => setFormData({ ...formData, punctuality_rating: v })}
                size="sm"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Communication</Label>
              <StarRating 
                value={formData.communication_rating} 
                onChange={(v) => setFormData({ ...formData, communication_rating: v })}
                size="sm"
              />
            </div>
          </div>

          {/* Review Text */}
          <div className="space-y-2">
            <Label>Your Review (Optional)</Label>
            <Textarea
              value={formData.review_text}
              onChange={(e) => setFormData({ ...formData, review_text: e.target.value })}
              placeholder="Share your experience with this guard..."
              rows={4}
            />
          </div>

          <Button type="submit" className="w-full" disabled={saving || formData.rating === 0}>
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Submit Review'
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface ReviewsListProps {
  guardId: string;
}

export function ReviewsList({ guardId }: ReviewsListProps) {
  const { reviews, loading, averageRating } = useGuardReviews(guardId);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Star className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No reviews yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex items-center gap-4 p-4 rounded-xl bg-primary/5">
        <div className="text-center">
          <p className="text-3xl font-bold">{averageRating.toFixed(1)}</p>
          <div className="flex items-center gap-0.5 mt-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= averageRating
                    ? 'text-yellow-500 fill-yellow-500'
                    : 'text-muted-foreground'
                }`}
              />
            ))}
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Reviews List */}
      <div className="space-y-3">
        {reviews.map((review, index) => (
          <motion.div
            key={review.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="p-4 rounded-xl bg-secondary/50"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= review.rating
                        ? 'text-yellow-500 fill-yellow-500'
                        : 'text-muted-foreground'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">
                {new Date(review.created_at).toLocaleDateString()}
              </span>
            </div>
            {review.review_text && (
              <p className="text-sm text-foreground">{review.review_text}</p>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
