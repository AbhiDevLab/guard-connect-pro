import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield, Clock, MapPin, AlertTriangle, CheckCircle, Camera, Bell } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { AlertCard, Alert } from "@/components/dashboard/AlertCard";
import { GPSTrackingWidget } from "@/components/guard/GPSTrackingWidget";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const mockIncidents: Alert[] = [
  { id: "1", type: "warning", title: "Suspicious Activity", message: "Reported at North Gate entrance", time: "20 mins ago" },
  { id: "2", type: "info", title: "Patrol Checkpoint", message: "Checkpoint B completed", time: "45 mins ago", read: true },
];

interface Booking {
  id: string;
  location_address: string;
  scheduled_date: string;
  start_time: string;
  duration_hours: number;
  status: string;
  service_type: string;
}

const GuardDashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [checkpoints, setCheckpoints] = useState([
    { id: 1, name: "Main Entrance", completed: false, time: null as string | null },
    { id: 2, name: "Parking Level 1", completed: false, time: null as string | null },
    { id: 3, name: "Parking Level 2", completed: false, time: null as string | null },
    { id: 4, name: "Rooftop Access", completed: false, time: null as string | null },
  ]);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  // Fetch active booking for this guard
  useEffect(() => {
    async function fetchActiveBooking() {
      if (!user) return;

      // First get guard id
      const { data: guard } = await supabase
        .from('guards')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!guard) return;

      // Get active/in-progress booking
      const { data: booking } = await supabase
        .from('bookings')
        .select('*')
        .eq('guard_id', guard.id)
        .in('status', ['confirmed', 'in_progress'])
        .order('scheduled_date', { ascending: true })
        .limit(1)
        .single();

      if (booking) {
        setActiveBooking(booking);
      }
    }

    fetchActiveBooking();
  }, [user]);

  const handleCheckpoint = (checkpointId: number) => {
    setCheckpoints(prev => prev.map(cp => {
      if (cp.id === checkpointId && !cp.completed) {
        toast.success(`Checkpoint ${cp.name} marked complete`);
        return { ...cp, completed: true, time: new Date().toLocaleTimeString() };
      }
      return cp;
    }));
  };

  const handleSOS = () => {
    toast.error('SOS Alert Sent!', {
      description: 'Emergency services and supervisor have been notified.',
      duration: 10000,
    });
  };

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Guard';
  const completedCheckpoints = checkpoints.filter(cp => cp.completed).length;

  return (
    <DashboardLayout role="guard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Good Morning, {userName}</h1>
            <p className="text-muted-foreground mt-1">
              {activeBooking ? `Your shift at ${activeBooking.location_address}` : 'No active shift'}
            </p>
          </div>
          <Button variant="destructive" size="lg" className="gap-2" onClick={handleSOS}>
            <AlertTriangle className="w-5 h-5" />
            SOS Emergency
          </Button>
        </div>

        {/* GPS Tracking Widget */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {/* Current Shift Card */}
            <div className="glass-card-elevated p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-14 h-14 rounded-2xl flex items-center justify-center",
                    activeBooking ? "bg-success/10" : "bg-muted"
                  )}>
                    <CheckCircle className={cn(
                      "w-7 h-7",
                      activeBooking ? "text-success" : "text-muted-foreground"
                    )} />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">
                      {activeBooking ? 'Currently On Duty' : 'No Active Shift'}
                    </h2>
                    {activeBooking && (
                      <p className="text-muted-foreground">
                        {activeBooking.start_time} ({activeBooking.duration_hours}h)
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline">
                    <Clock className="w-4 h-4 mr-2" />
                    Take Break
                  </Button>
                  <Button variant="accent">
                    <Camera className="w-4 h-4 mr-2" />
                    Report Incident
                  </Button>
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
              <div className="mt-6">
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Patrol Checkpoints</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {checkpoints.map((checkpoint) => (
                    <motion.div
                      key={checkpoint.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleCheckpoint(checkpoint.id)}
                      className={cn(
                        "p-4 rounded-xl border transition-all cursor-pointer",
                        checkpoint.completed
                          ? "bg-success/10 border-success/30"
                          : "bg-secondary border-border hover:border-primary/30"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        {checkpoint.completed ? (
                          <CheckCircle className="w-4 h-4 text-success" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
                        )}
                        <span className="text-sm font-medium text-foreground">{checkpoint.name}</span>
                      </div>
                      {checkpoint.completed && checkpoint.time && (
                        <p className="text-xs text-muted-foreground">{checkpoint.time}</p>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* GPS Tracking Widget */}
          <div>
            <GPSTrackingWidget bookingId={activeBooking?.id} />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={<Clock className="w-6 h-6" />}
            label="Hours Today"
            value="5h 32m"
            color="primary"
          />
          <StatCard
            icon={<MapPin className="w-6 h-6" />}
            label="Checkpoints Done"
            value={`${completedCheckpoints} / ${checkpoints.length}`}
            color="success"
          />
          <StatCard
            icon={<AlertTriangle className="w-6 h-6" />}
            label="Incidents Reported"
            value={0}
            color="accent"
          />
          <StatCard
            icon={<Shield className="w-6 h-6" />}
            label="Shifts This Week"
            value={5}
            color="primary"
          />
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-4">Recent Incidents</h2>
            <div className="space-y-3">
              {mockIncidents.map((incident) => (
                <AlertCard key={incident.id} alert={incident} />
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-4">
              <Button variant="glass" className="h-24 flex-col gap-2">
                <Camera className="w-8 h-8" />
                <span>Take Photo</span>
              </Button>
              <Button variant="glass" className="h-24 flex-col gap-2">
                <Bell className="w-8 h-8" />
                <span>Report Issue</span>
              </Button>
              <Button variant="glass" className="h-24 flex-col gap-2">
                <MapPin className="w-8 h-8" />
                <span>Mark Checkpoint</span>
              </Button>
              <Button variant="glass" className="h-24 flex-col gap-2">
                <Clock className="w-8 h-8" />
                <span>End Shift</span>
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default GuardDashboard;
