import { motion } from "framer-motion";
import { Shield, MapPin, Bell, FileText, Calendar, Clock, Loader2, Heart, RefreshCw, Users, Crown, CreditCard, ArrowRight } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useBookings } from "@/hooks/useBookings";
import { useAlerts } from "@/hooks/useAlerts";
import { useFavoriteGuards } from "@/hooks/useFavoriteGuards";
import { useRecurringBookings } from "@/hooks/useRecurringBookings";
import { useSubscription } from "@/hooks/useSubscription";
import { FavoriteGuardsList } from "@/components/client/FavoriteGuards";
import { RecurringBookingsList } from "@/components/client/RecurringBookings";
import { SOSButton } from "@/components/client/SOSButton";
import { PendingPaymentsCard } from "@/components/client/PendingPaymentsCard";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow, format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const statusColors: Record<string, string> = {
  pending: "bg-accent/10 text-accent border-accent/30",
  requested: "bg-warning/10 text-warning border-warning/30",
  awaiting_payment: "bg-destructive/10 text-destructive border-destructive/30",
  confirmed: "bg-primary/10 text-primary border-primary/30",
  in_progress: "bg-success/10 text-success border-success/30",
  completed: "bg-muted text-muted-foreground border-border",
  cancelled: "bg-destructive/10 text-destructive border-destructive/30"
};

const ClientDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { activeBookings, awaitingPaymentBookings, completedBookings, loading: bookingsLoading, refetch } = useBookings();
  const { alerts, unreadCount } = useAlerts();
  const { favorites } = useFavoriteGuards();
  const { recurringBookings } = useRecurringBookings();
  const { subscribed, tier, tierConfig, getDiscount, subscriptionEnd, openCustomerPortal } = useSubscription();
  const [profileName, setProfileName] = useState<string | null>(null);

  // Fetch display name from profiles table
  useEffect(() => {
    async function fetchProfileName() {
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .maybeSingle();
      if (data?.full_name) setProfileName(data.full_name);
    }
    fetchProfileName();
  }, [user]);

  // Handle payment success redirect
  useEffect(() => {
    const paymentStatus = searchParams.get('payment');
    const bookingId = searchParams.get('booking');
    
    if (paymentStatus === 'success' && bookingId) {
      // Verify the payment and confirm the booking
      const verifyPayment = async () => {
        try {
          const { supabase } = await import('@/integrations/supabase/client');
          const { data, error } = await supabase.functions.invoke('verify-payment', {
            body: { bookingId }
          });

          if (error) throw error;

          if (data?.verified) {
            toast({
              title: "Payment Successful! 🎉",
              description: "Your booking has been confirmed. Your guard will be ready on the scheduled date."
            });
          } else {
            toast({
              title: "Payment Processing",
              description: "Your payment is being processed. We'll update your booking shortly."
            });
          }
        } catch (err) {
          console.error('Payment verification error:', err);
          toast({
            title: "Payment Received",
            description: "Your payment was received. Refreshing your bookings..."
          });
        }
        
        // Clear the URL params and refresh
        navigate('/client', { replace: true });
        refetch();
      };

      verifyPayment();
    }
  }, [searchParams, toast, navigate, refetch]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  const userName = profileName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Client';
  const loading = bookingsLoading;

  // Get guards from active bookings that have guards assigned
  const activeGuards = activeBookings.filter(b => b.guard && b.status === 'in_progress');

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        {/* Header */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Welcome back, {userName}</h1>
                {subscribed && tierConfig ? (
                  <Link to="/subscription">
                    <Badge 
                      variant="default" 
                      className={cn(
                        "cursor-pointer hover:opacity-80 transition-opacity flex items-center gap-1.5",
                        tier === 'enterprise' && "bg-gradient-to-r from-amber-500 to-yellow-500 text-white border-0",
                        tier === 'professional' && "bg-gradient-to-r from-purple-500 to-indigo-500 text-white border-0",
                        tier === 'basic' && "bg-gradient-to-r from-blue-500 to-cyan-500 text-white border-0"
                      )}
                    >
                      <Crown className="w-3 h-3" />
                      {tierConfig.name} • {getDiscount()}% off
                    </Badge>
                  </Link>
                ) : (
                  <Link to="/subscription">
                    <Badge variant="outline" className="cursor-pointer hover:bg-muted transition-colors">
                      Free Plan
                    </Badge>
                  </Link>
                )}
              </div>
              <p className="text-muted-foreground mt-1 text-sm sm:text-base">Here's your security overview</p>
            </div>
            <Link to="/client/book" className="self-start sm:self-auto">
              <Button variant="hero" size="lg">
                <Calendar className="w-5 h-5" />
                Book a Guard
              </Button>
            </Link>
          </div>
        </div>

        {/* Emergency Panic Section - no card, just floating button with glow */}
        <div className="relative flex items-center justify-center py-6">
          <SOSButton 
            bookingId={activeBookings.find(b => b.status === 'in_progress')?.id}
            size="lg"
          />
        </div>

        {/* Stats Grid - 2 cols on mobile, 4 on desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            icon={<Shield className="w-5 h-5" />}
            label="Active Guards"
            value={activeGuards.length}
            color="success"
          />
          <StatCard
            icon={<Calendar className="w-5 h-5" />}
            label="Active Bookings"
            value={activeBookings.length}
            color="primary"
          />
          <StatCard
            icon={<Bell className="w-5 h-5" />}
            label="Unread Alerts"
            value={unreadCount}
            color="accent"
          />
          <StatCard
            icon={<FileText className="w-5 h-5" />}
            label="Total Bookings"
            value={activeBookings.length + completedBookings.length}
            color="primary"
          />
        </div>

        {/* Pending Payments */}
        {awaitingPaymentBookings.length > 0 && (
          <PendingPaymentsCard 
            bookings={awaitingPaymentBookings} 
            onPaymentComplete={refetch}
          />
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Active Bookings */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Active Bookings</h2>
              <Link to="/client/history" className="text-xs text-primary hover:underline font-medium">View All</Link>
            </div>
            
            {loading ? (
              <div className="rounded-2xl border border-border bg-card p-8 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : activeBookings.length > 0 ? (
              <div className="space-y-3">
                {activeBookings.slice(0, 3).map(booking => (
                  <motion.div 
                    key={booking.id}
                    whileHover={{ y: -1 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-2xl border border-border bg-card p-4 hover:border-primary/30 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-foreground capitalize text-sm">
                          {booking.service_type} Security
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate max-w-[180px]">{booking.location_address}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span>{booking.scheduled_date} · {booking.start_time}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={cn(
                          "text-[10px] px-2 py-0.5 rounded-full capitalize font-medium",
                          booking.status === 'in_progress' && "bg-success/10 text-success",
                          booking.status === 'pending' && "bg-accent/10 text-accent",
                          booking.status === 'confirmed' && "bg-primary/10 text-primary",
                          booking.status === 'requested' && "bg-warning/10 text-warning",
                        )}>
                          {booking.status.replace('_', ' ')}
                        </span>
                        <p className="text-base font-bold text-foreground mt-1.5">
                          ${booking.total_amount?.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    
                    {booking.guard && (
                      <div className="mt-3 pt-3 border-t border-border/60 flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center text-success font-semibold text-sm shrink-0">
                          {booking.guard.full_name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground text-sm truncate">{booking.guard.full_name}</p>
                          <p className="text-xs text-muted-foreground">Assigned Guard · ★ {booking.guard.rating}</p>
                        </div>
                        {booking.status === 'in_progress' && (
                          <Link to="/client/tracking" className="ml-auto">
                            <Button variant="outline" size="sm" className="h-7 text-xs">
                              <MapPin className="w-3 h-3 mr-1" />
                              Track
                            </Button>
                          </Link>
                        )}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-8 text-center">
                <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium text-foreground mb-1 text-sm">No active bookings</p>
                <p className="text-xs text-muted-foreground mb-4">Book a guard to get started</p>
                <Link to="/client/book">
                  <Button variant="hero" size="sm">Book a Guard</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Recent Alerts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Recent Alerts</h2>
              <Link to="/client/alerts" className="text-xs text-primary hover:underline font-medium">View All</Link>
            </div>
            
            {alerts.length > 0 ? (
              <div className="space-y-2">
                {alerts.slice(0, 5).map(alert => (
                  <motion.div 
                    key={alert.id}
                    whileHover={{ x: 2 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      "rounded-xl border bg-card p-3 cursor-pointer border-l-4",
                      alert.type === 'info' && "border-l-primary",
                      alert.type === 'success' && "border-l-success",
                      alert.type === 'warning' && "border-l-accent",
                      alert.type === 'error' && "border-l-destructive"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-medium text-foreground text-xs leading-snug">{alert.title}</h4>
                      {!alert.is_read && <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1" />}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{alert.message}</p>
                    <p className="text-[10px] text-muted-foreground/70 mt-1.5">
                      {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                    </p>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-6 text-center">
                <Bell className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No alerts yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Subscription Status Card */}
        <Card className={cn(
          "border-2",
          subscribed && tier === 'enterprise' && "border-amber-500/30 bg-gradient-to-br from-amber-500/5 to-yellow-500/5",
          subscribed && tier === 'professional' && "border-purple-500/30 bg-gradient-to-br from-purple-500/5 to-indigo-500/5",
          subscribed && tier === 'basic' && "border-blue-500/30 bg-gradient-to-br from-blue-500/5 to-cyan-500/5",
          !subscribed && "border-border"
        )}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CreditCard className="w-5 h-5" />
              Subscription Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {subscribed && tierConfig ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className={cn(
                      "w-5 h-5",
                      tier === 'enterprise' && "text-amber-500",
                      tier === 'professional' && "text-purple-500",
                      tier === 'basic' && "text-blue-500"
                    )} />
                    <span className="font-semibold text-foreground">{tierConfig.name} Plan</span>
                  </div>
                  <Badge 
                    variant="default" 
                    className={cn(
                      tier === 'enterprise' && "bg-amber-500/10 text-amber-500 border border-amber-500/30",
                      tier === 'professional' && "bg-purple-500/10 text-purple-500 border border-purple-500/30",
                      tier === 'basic' && "bg-blue-500/10 text-blue-500 border border-blue-500/30"
                    )}
                  >
                    {getDiscount()}% Discount
                  </Badge>
                </div>
                
                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
                  <div>
                    <p className="text-xs text-muted-foreground">Monthly Price</p>
                    <p className="text-lg font-semibold text-foreground">${tierConfig.price}/mo</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Renewal Date</p>
                    <p className="text-lg font-semibold text-foreground">
                      {subscriptionEnd ? format(new Date(subscriptionEnd), 'MMM d, yyyy') : 'N/A'}
                    </p>
                  </div>
                </div>

                {subscriptionEnd && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span>Renews {formatDistanceToNow(new Date(subscriptionEnd), { addSuffix: true })}</span>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => openCustomerPortal()}
                  >
                    Manage Subscription
                  </Button>
                  <Link to="/subscription" className="flex-1">
                    <Button variant="glass" size="sm" className="w-full">
                      Change Plan
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                  <Crown className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="font-medium text-foreground mb-1">Free Plan</p>
                <p className="text-sm text-muted-foreground mb-4">
                  Upgrade to get up to 15% off on all bookings
                </p>
                <Link to="/subscription">
                  <Button variant="hero" size="sm">
                    View Plans
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Favorites and Recurring Bookings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Favorite Guards */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <Heart className="w-5 h-5 text-destructive" />
                Favorite Guards
              </h2>
            </div>
            <FavoriteGuardsList />
          </div>

          {/* Recurring Bookings */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-primary" />
                Recurring Bookings
              </h2>
            </div>
            <RecurringBookingsList />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="glass-card p-6">
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
            <Link to="/client/book">
              <Button variant="glass" className="w-full h-16 sm:h-20 flex-col gap-1 sm:gap-2 text-xs sm:text-sm">
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>Book Guard</span>
              </Button>
            </Link>
            <Link to="/client/browse">
              <Button variant="glass" className="w-full h-16 sm:h-20 flex-col gap-1 sm:gap-2 text-xs sm:text-sm">
                <Users className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>Browse Guards</span>
              </Button>
            </Link>
            <Link to="/client/tracking">
              <Button variant="glass" className="w-full h-16 sm:h-20 flex-col gap-1 sm:gap-2 text-xs sm:text-sm">
                <MapPin className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>Track Guards</span>
              </Button>
            </Link>
            <Link to="/client/history">
              <Button variant="glass" className="w-full h-16 sm:h-20 flex-col gap-1 sm:gap-2 text-xs sm:text-sm">
                <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>View History</span>
              </Button>
            </Link>
            <Link to="/client/chat" className="col-span-2 sm:col-span-1">
              <Button variant="glass" className="w-full h-16 sm:h-20 flex-col gap-1 sm:gap-2 text-xs sm:text-sm">
                <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
                <span>24/7 Support</span>
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default ClientDashboard;