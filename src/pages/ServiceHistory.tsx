import { useState } from "react";
import { motion } from "framer-motion";
import { Clock, MapPin, Calendar, X, CheckCircle, Loader2, Star } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useBookings, Booking } from "@/hooks/useBookings";
import { useGuardReviews } from "@/hooks/useGuardReviews";
import { ReviewDialog } from "@/components/client/ReviewDialog";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

const statusColors = {
  pending: "bg-accent/10 text-accent",
  confirmed: "bg-primary/10 text-primary",
  in_progress: "bg-success/10 text-success",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/10 text-destructive"
};

const statusLabels = {
  pending: "Pending",
  confirmed: "Confirmed",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled"
};

const ServiceHistory = () => {
  const { completedBookings, activeBookings, loading, cancelBooking } = useBookings();
  const { reviews, hasReviewedBooking } = useGuardReviews();
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);

  const BookingCard = ({ booking }: { booking: Booking }) => (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground capitalize">
            {booking.service_type} Security
          </h3>
          <p className="text-sm text-muted-foreground">
            Booking #{booking.id.slice(0, 8)}
          </p>
        </div>
        <span className={cn(
          "px-3 py-1 rounded-full text-xs font-medium",
          statusColors[booking.status]
        )}>
          {statusLabels[booking.status]}
        </span>
      </div>

      <div className="space-y-2 text-sm mb-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <MapPin className="w-4 h-4" />
          <span>{booking.location_address}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="w-4 h-4" />
          <span>{format(new Date(booking.scheduled_date), 'PPP')}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span>{booking.start_time} ({booking.duration_hours} hours)</span>
        </div>
      </div>

      {booking.guard && (
        <div className="pt-4 border-t border-border mb-4">
          <p className="text-sm text-muted-foreground mb-2">Assigned Guard:</p>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
              {booking.guard.full_name.charAt(0)}
            </div>
            <div>
              <p className="font-medium text-foreground">{booking.guard.full_name}</p>
              <p className="text-xs text-muted-foreground">★ {booking.guard.rating} rating</p>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pt-4 border-t border-border">
        <div>
          <p className="text-xs text-muted-foreground">Total Amount</p>
          <p className="text-lg font-semibold text-foreground">${booking.total_amount?.toFixed(2)}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn(
            "text-xs px-2 py-1 rounded",
            booking.payment_status === 'paid' ? 'bg-success/10 text-success' : 'bg-accent/10 text-accent'
          )}>
            {booking.payment_status === 'paid' ? 'Paid' : 'Unpaid'}
          </span>
          {booking.status === 'pending' && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => cancelBooking(booking.id)}
            >
              <X className="w-4 h-4 mr-1" />
              Cancel
            </Button>
          )}
          {booking.status === 'completed' && booking.guard && !hasReviewedBooking(booking.id) && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setReviewBooking(booking)}
            >
              <Star className="w-4 h-4 mr-1" />
              Review
            </Button>
          )}
          {booking.status === 'completed' && hasReviewedBooking(booking.id) && (
            <span className="text-xs text-success flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> Reviewed
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        <div>
          <h1 className="text-3xl font-bold text-foreground">Service History</h1>
          <p className="text-muted-foreground mt-1">View all your past and current bookings</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Active Bookings */}
            {activeBookings.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                  Active Bookings
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeBookings.map(booking => (
                    <BookingCard key={booking.id} booking={booking} />
                  ))}
                </div>
              </div>
            )}

            {/* Completed Bookings */}
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-4">Past Bookings</h2>
              {completedBookings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {completedBookings.map(booking => (
                    <BookingCard key={booking.id} booking={booking} />
                  ))}
                </div>
              ) : (
                <div className="glass-card p-12 text-center">
                  <CheckCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No completed bookings yet</p>
                </div>
              )}
            </div>
          </>
        )}

        {reviewBooking && reviewBooking.guard && (
          <ReviewDialog
            open={!!reviewBooking}
            onOpenChange={(open) => !open && setReviewBooking(null)}
            bookingId={reviewBooking.id}
            guardId={reviewBooking.guard.id}
            guardName={reviewBooking.guard.full_name}
          />
        )}
      </motion.div>
    </DashboardLayout>
  );
};

export default ServiceHistory;