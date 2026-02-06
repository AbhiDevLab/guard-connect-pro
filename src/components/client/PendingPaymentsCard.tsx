import { useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Calendar, Clock, MapPin, Loader2, Shield, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Booking } from '@/hooks/useBookings';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface PendingPaymentsCardProps {
  bookings: Booking[];
  onPaymentComplete?: () => void;
}

export function PendingPaymentsCard({ bookings, onPaymentComplete }: PendingPaymentsCardProps) {
  const { toast } = useToast();
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handlePayment = async (booking: Booking) => {
    setProcessingId(booking.id);
    
    try {
      const { data, error } = await supabase.functions.invoke('create-payment', {
        body: {
          bookingId: booking.id,
          hours: booking.duration_hours,
          numGuards: booking.num_guards
        }
      });

      if (error) throw error;

      if (data?.url) {
        // Open Stripe checkout in new tab
        window.open(data.url, '_blank');
        toast({
          title: "Redirecting to Payment",
          description: "Complete your payment in the new tab to confirm your booking."
        });
        onPaymentComplete?.();
      }
    } catch (err) {
      console.error('Payment error:', err);
      toast({
        title: "Payment Failed",
        description: (err as Error).message || "Unable to process payment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setProcessingId(null);
    }
  };

  if (bookings.length === 0) {
    return null;
  }

  return (
    <Card className="border-2 border-warning/30 bg-gradient-to-br from-warning/5 to-accent/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg text-warning">
          <CreditCard className="w-5 h-5" />
          Payment Required
          <Badge variant="destructive" className="ml-auto">
            {bookings.length} pending
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          The following bookings have been accepted by guards and require payment to confirm.
        </p>
        
        {bookings.map((booking, index) => (
          <motion.div
            key={booking.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="p-4 rounded-xl bg-background border border-border"
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold text-foreground capitalize">
                    {booking.service_type} Security
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {booking.num_guards} guard(s) • {booking.duration_hours}h
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-primary flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  {booking.total_amount?.toFixed(2) || '0.00'}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm mb-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>{new Date(booking.scheduled_date).toLocaleDateString('en-US', { 
                  weekday: 'short', 
                  month: 'short', 
                  day: 'numeric' 
                })}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>{booking.start_time}</span>
              </div>
              <div className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="line-clamp-1">{booking.location_address}</span>
              </div>
            </div>

            {booking.guard && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-success/10 border border-success/20 mb-4">
                <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center text-success font-semibold text-sm">
                  {booking.guard.full_name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{booking.guard.full_name}</p>
                  <p className="text-xs text-success">✓ Accepted your request</p>
                </div>
              </div>
            )}

            <Button
              variant="accent"
              size="lg"
              className="w-full"
              onClick={() => handlePayment(booking)}
              disabled={processingId === booking.id}
            >
              {processingId === booking.id ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pay ${booking.total_amount?.toFixed(2)} to Confirm
                </>
              )}
            </Button>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}
