import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { 
  Shield, Clock, MapPin, CheckCircle, 
  Camera, Bell, Play, Square, Loader2, AlertTriangle 
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { AlertCard, Alert } from "@/components/dashboard/AlertCard";
import { GPSTrackingWidget } from "@/components/guard/GPSTrackingWidget";
import { IncidentReportDialog } from "@/components/guard/IncidentReportDialog";
import { GuardSOSButton } from "@/components/guard/GuardSOSButton";
import { BookingRequestsCard } from "@/components/guard/BookingRequestsCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useShifts } from "@/hooks/useShifts";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const GuardDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { 
    activeShift, 
    checkpoints, 
    loading, 
    guardId, 
    checkIn, 
    checkOut, 
    completeCheckpoint 
  } = useShifts();
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [incidents, setIncidents] = useState<Alert[]>([]);
  const [checkingRegistration, setCheckingRegistration] = useState(true);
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

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  // Check if guard has completed registration
  useEffect(() => {
    async function checkRegistration() {
      if (!guardId) {
        setCheckingRegistration(false);
        return;
      }

      const { data: registration } = await supabase
        .from('guard_registration_details')
        .select('registration_completed')
        .eq('guard_id', guardId)
        .maybeSingle();

      // If no registration or not completed, redirect to registration
      if (!registration || !registration.registration_completed) {
        navigate('/guard/register', { replace: true });
        return;
      }

      setCheckingRegistration(false);
    }

    if (guardId) {
      checkRegistration();
    }
  }, [guardId, navigate]);

  // Fetch active booking for this guard
  useEffect(() => {
    async function fetchActiveBooking() {
      if (!guardId) return;

      const { data: booking } = await supabase
        .from('bookings')
        .select('*')
        .eq('guard_id', guardId)
        .in('status', ['confirmed', 'in_progress'])
        .order('scheduled_date', { ascending: true })
        .limit(1)
        .single();

      if (booking) {
        setActiveBooking(booking);
      }
    }

    fetchActiveBooking();
  }, [guardId]);

  // Fetch recent incidents
  useEffect(() => {
    async function fetchIncidents() {
      if (!guardId) return;

      const { data } = await supabase
        .from('incidents')
        .select('*')
        .eq('guard_id', guardId)
        .order('created_at', { ascending: false })
        .limit(5);

      if (data) {
        setIncidents(data.map(inc => ({
          id: inc.id,
          type: inc.severity === 'critical' ? 'error' : inc.severity === 'high' ? 'warning' : 'info',
          title: inc.title,
          message: inc.description.slice(0, 100),
          time: new Date(inc.created_at).toLocaleString(),
        })));
      }
    }

    fetchIncidents();
  }, [guardId]);

  const handleCheckIn = async () => {
    await checkIn(activeBooking?.id);
  };

  const handleCheckOut = async () => {
    if (window.confirm('Are you sure you want to end your shift?')) {
      await checkOut();
    }
  };


  const userName = profileName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Guard';
  const completedCheckpoints = checkpoints.filter(cp => cp.completed_at).length;

  // Calculate shift duration
  const shiftDuration = activeShift?.check_in_time
    ? ((Date.now() - new Date(activeShift.check_in_time).getTime()) / (1000 * 60 * 60)).toFixed(1)
    : '0';

  if (authLoading || checkingRegistration) {
    return (
      <DashboardLayout role="guard">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="guard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Good Morning, {userName}</h1>
            <p className="text-muted-foreground mt-1">
              {activeShift 
                ? `On duty at ${activeBooking?.location_address || 'your assigned location'}` 
                : activeBooking 
                  ? `Ready to start at ${activeBooking.location_address}`
                  : 'No active shift'}
            </p>
          </div>
        </div>

        {/* Guard Panic Button - floating glowy, same as client */}
        <div className="relative flex items-center justify-center py-4">
          <GuardSOSButton 
            guardId={guardId} 
            bookingId={activeShift?.booking_id || activeBooking?.id}
            variant="default"
          />
        </div>

        {/* GPS Tracking + Current Shift */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="lg:col-span-2">
            {/* Current Shift Card */}
            <div className="glass-card-elevated p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 sm:mb-6">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-14 h-14 rounded-2xl flex items-center justify-center",
                    activeShift ? "bg-success/10" : activeBooking ? "bg-warning/10" : "bg-muted"
                  )}>
                    {activeShift ? (
                      <CheckCircle className="w-7 h-7 text-success" />
                    ) : (
                      <Clock className="w-7 h-7 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">
                      {activeShift ? 'Currently On Duty' : activeBooking ? 'Ready to Start' : 'No Active Shift'}
                    </h2>
                    {activeShift && (
                      <p className="text-muted-foreground">
                        Started at {new Date(activeShift.check_in_time!).toLocaleTimeString()}
                      </p>
                    )}
                    {!activeShift && activeBooking && (
                      <p className="text-muted-foreground">
                        Scheduled: {activeBooking.scheduled_date} at {activeBooking.start_time}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-3">
                  {!activeShift ? (
                    <Button 
                      variant="default" 
                      onClick={handleCheckIn}
                      disabled={loading}
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Check In
                    </Button>
                  ) : (
                    <Button 
                      variant="outline" 
                      onClick={handleCheckOut}
                      disabled={loading}
                    >
                      <Square className="w-4 h-4 mr-2" />
                      Check Out
                    </Button>
                  )}
                  <IncidentReportDialog
                    guardId={guardId}
                    bookingId={activeBooking?.id}
                    shiftId={activeShift?.id}
                  />
                </div>
              </div>

              {/* Location */}
              {activeBooking && (
                <div className="flex items-center gap-2 text-muted-foreground mb-4">
                  <MapPin className="w-4 h-4" />
                  <span>{activeBooking.location_address}</span>
                </div>
              )}

              {/* Checkpoints */}
              {activeShift && checkpoints.length > 0 && (
                <div className="mt-4 sm:mt-6">
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">Patrol Checkpoints</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
                    {checkpoints.map((checkpoint) => (
                      <motion.div
                        key={checkpoint.id}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => !checkpoint.completed_at && completeCheckpoint(checkpoint.id)}
                        className={cn(
                          "p-4 rounded-xl border transition-all cursor-pointer",
                          checkpoint.completed_at
                            ? "bg-success/10 border-success/30"
                            : "bg-secondary border-border hover:border-primary/30"
                        )}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {checkpoint.completed_at ? (
                            <CheckCircle className="w-4 h-4 text-success" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
                          )}
                          <span className="text-sm font-medium text-foreground">{checkpoint.name}</span>
                        </div>
                        {checkpoint.completed_at && (
                          <p className="text-xs text-muted-foreground">
                            {new Date(checkpoint.completed_at).toLocaleTimeString()}
                          </p>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* GPS Tracking Widget */}
          <div>
            <GPSTrackingWidget bookingId={activeBooking?.id} />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          <StatCard
            icon={<Clock className="w-6 h-6" />}
            label="Hours Today"
            value={`${shiftDuration}h`}
            color="primary"
          />
          <StatCard
            icon={<MapPin className="w-6 h-6" />}
            label="Checkpoints Done"
            value={`${completedCheckpoints} / ${checkpoints.length || 4}`}
            color="success"
          />
          <StatCard
            icon={<AlertTriangle className="w-6 h-6" />}
            label="Incidents Reported"
            value={incidents.length}
            color="accent"
          />
          <StatCard
            icon={<Shield className="w-6 h-6" />}
            label="Status"
            value={activeShift ? 'On Duty' : 'Off Duty'}
            color={activeShift ? "success" : "primary"}
          />
        </div>

        {/* Booking Requests & Recent Incidents */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Booking Requests */}
          <BookingRequestsCard guardId={guardId} />

          {/* Recent Incidents */}
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-4">Recent Incidents</h2>
            {incidents.length > 0 ? (
              <div className="space-y-3">
                {incidents.map((incident) => (
                  <AlertCard key={incident.id} alert={incident} />
                ))}
              </div>
            ) : (
              <div className="glass-card p-8 text-center text-muted-foreground">
                <Shield className="w-10 h-10 mx-auto mb-3 opacity-50" />
                <p>No incidents reported yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-xl font-semibold text-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <IncidentReportDialog
              guardId={guardId}
              bookingId={activeBooking?.id}
              shiftId={activeShift?.id}
              trigger={
                <Button variant="glass" className="h-24 flex-col gap-2 w-full">
                  <Camera className="w-8 h-8" />
                  <span>Report Incident</span>
                </Button>
              }
            />
            <Button 
              variant="glass" 
              className="h-24 flex-col gap-2"
              onClick={() => navigate('/guard/profile')}
            >
              <Bell className="w-8 h-8" />
              <span>My Profile</span>
            </Button>
            <Button 
              variant="glass" 
              className="h-24 flex-col gap-2"
              onClick={() => {
                const uncompletedCheckpoint = checkpoints.find(cp => !cp.completed_at);
                if (uncompletedCheckpoint) {
                  completeCheckpoint(uncompletedCheckpoint.id);
                } else {
                  toast.info('All checkpoints completed!');
                }
              }}
              disabled={!activeShift}
            >
              <MapPin className="w-8 h-8" />
              <span>Mark Checkpoint</span>
            </Button>
            <Button 
              variant="glass" 
              className="h-24 flex-col gap-2"
              onClick={activeShift ? handleCheckOut : handleCheckIn}
            >
              {activeShift ? <Square className="w-8 h-8" /> : <Play className="w-8 h-8" />}
              <span>{activeShift ? 'End Shift' : 'Start Shift'}</span>
            </Button>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default GuardDashboard;
