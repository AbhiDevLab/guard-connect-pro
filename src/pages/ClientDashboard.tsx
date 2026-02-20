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

        {/* Emergency Panic Section */}
        <div className="relative overflow-hidden rounded-xl border border-destructive/20 bg-gradient-to-r from-destructive/10 via-card to-card py-4 px-4">
          {/* Background glow */}
          <div className="absolute -left-8 top-1/2 -translate-y-1/2 w-40 h-40 rounded-full bg-destructive/15 blur-2xl pointer-events-none" />
          <div className="absolute right-0 top-0 w-full h-full bg-[radial-gradient(ellipse_at_right,hsl(var(--destructive)/0.05),transparent_60%)] pointer-events-none" />

          <div className="relative flex items-center gap-4">
            {/* Panic Button - larger for mobile */}
            <div className="shrink-0">
              <SOSButton 
                bookingId={activeBookings.find(b => b.status === 'in_progress')?.id}
                size="lg"
              />
            </div>

            {/* Divider */}
            <div className="w-px h-14 bg-destructive/20 shrink-0" />

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-destructive animate-pulse shrink-0" />
                <h2 className="text-sm font-bold text-foreground tracking-wide uppercase">Emergency Panic Button</h2>
              </div>
              <p className="text-xs text-muted-foreground leading-snug mb-2">Tap to alert response team instantly</p>
              <div className="flex flex-wrap gap-1.5">
                <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-1.5 py-0.5 rounded-full uppercase tracking-wide">GPS Live</span>
                <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-1.5 py-0.5 rounded-full uppercase tracking-wide">911 Auto-Call</span>
                <span className="text-[9px] font-semibold bg-destructive/10 text-destructive border border-destructive/20 px-1.5 py-0.5 rounded-full uppercase tracking-wide">24/7 Alerts</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={<Shield className="w-6 h-6" />}
            label="Active Guards"
            value={activeGuards.length}
            color="success"
          />
          <StatCard
            icon={<Calendar className="w-6 h-6" />}
            label="Active Bookings"
            value={activeBookings.length}
            color="primary"
          />
          <StatCard
            icon={<Bell className="w-6 h-6" />}
            label="Unread Alerts"
            value={unreadCount}
            color="accent"
          />
          <StatCard
            icon={<FileText className="w-6 h-6" />}
            label="Total Bookings"
            value={activeBookings.length + completedBookings.length}
            color="primary"
          />
        </div>

        {/* Pending Payments - Show prominently if any */}
        {awaitingPaymentBookings.length > 0 && (
          <PendingPaymentsCard 
            bookings={awaitingPaymentBookings} 
            onPaymentComplete={refetch}
          />
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Bookings */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Active Bookings</h2>
              <Link to="/client/history" className="text-sm text-primary hover:underline">View All</Link>
            </div>
            
            {loading ? (
              <div className="glass-card p-8 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : activeBookings.length > 0 ? (
              <div className="space-y-4">
                {activeBookings.slice(0, 3).map(booking => (
                  <motion.div 
                    key={booking.id}
                    whileHover={{ scale: 1.01 }}
                    className={cn(
                      "glass-card p-5 border-l-4",
                      statusColors[booking.status]
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-foreground capitalize">
                          {booking.service_type} Security
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate max-w-[200px]">{booking.location_address}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <Calendar className="w-3 h-3" />
                          <span>{booking.scheduled_date} at {booking.start_time}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={cn(
                          "text-xs px-2 py-1 rounded-full capitalize",
                          booking.status === 'in_progress' && "bg-success/10 text-success",
                          booking.status === 'pending' && "bg-accent/10 text-accent",
                          booking.status === 'confirmed' && "bg-primary/10 text-primary"
                        )}>
                          {booking.status.replace('_', ' ')}
                        </span>
                        <p className="text-lg font-semibold text-foreground mt-2">
                          ${booking.total_amount?.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    
                    {booking.guard && (
                      <div className="mt-4 pt-4 border-t border-border flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success font-semibold">
                          {booking.guard.full_name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{booking.guard.full_name}</p>
                          <p className="text-xs text-muted-foreground">Assigned Guard • ★ {booking.guard.rating}</p>
                        </div>
                        {booking.status === 'in_progress' && (
                          <Link to="/client/tracking" className="ml-auto">
                            <Button variant="outline" size="sm">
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
              <div className="glass-card p-8 text-center">
                <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium text-foreground mb-2">No active bookings</p>
                <p className="text-muted-foreground mb-4">Book a guard to get started</p>
                <Link to="/client/book">
                  <Button variant="hero">Book a Guard</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Recent Alerts */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Recent Alerts</h2>
              <Link to="/client/alerts" className="text-sm text-primary hover:underline">View All</Link>
            </div>
            
            {alerts.length > 0 ? (
              <div className="space-y-3">
                {alerts.slice(0, 5).map(alert => (
                  <motion.div 
                    key={alert.id}
                    whileHover={{ x: 4 }}
                    className={cn(
                      "glass-card p-4 border-l-4 cursor-pointer",
                      !alert.is_read && "bg-card/80",
                      alert.type === 'info' && "border-l-primary",
                      alert.type === 'success' && "border-l-success",
                      alert.type === 'warning' && "border-l-accent",
                      alert.type === 'error' && "border-l-destructive"
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-medium text-foreground text-sm">{alert.title}</h4>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{alert.message}</p>
                      </div>
                      {!alert.is_read && <div className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                    </p>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="glass-card p-6 text-center">
                <Bell className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No alerts yet</p>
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