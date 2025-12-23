import { useEffect } from "react";
import { motion } from "framer-motion";
import { Shield, Clock, MapPin, AlertTriangle, CheckCircle, Camera, Bell } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { AlertCard, Alert } from "@/components/dashboard/AlertCard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const mockIncidents: Alert[] = [
  { id: "1", type: "warning", title: "Suspicious Activity", message: "Reported at North Gate entrance", time: "20 mins ago" },
  { id: "2", type: "info", title: "Patrol Checkpoint", message: "Checkpoint B completed", time: "45 mins ago", read: true },
];

const currentShift = {
  location: "Downtown Office Complex",
  startTime: "6:00 AM",
  endTime: "2:00 PM",
  checkedIn: true,
  checkpoints: [
    { id: 1, name: "Main Entrance", completed: true, time: "6:15 AM" },
    { id: 2, name: "Parking Level 1", completed: true, time: "6:45 AM" },
    { id: 3, name: "Parking Level 2", completed: false },
    { id: 4, name: "Rooftop Access", completed: false },
  ]
};

const GuardDashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Guard';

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
            <p className="text-muted-foreground mt-1">Your shift at {currentShift.location}</p>
          </div>
          <Button variant="destructive" size="lg" className="gap-2">
            <AlertTriangle className="w-5 h-5" />
            SOS Emergency
          </Button>
        </div>

        {/* Current Shift Card */}
        <div className="glass-card-elevated p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-success/10 flex items-center justify-center">
                <CheckCircle className="w-7 h-7 text-success" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Currently On Duty</h2>
                <p className="text-muted-foreground">{currentShift.startTime} - {currentShift.endTime}</p>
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
          <div className="flex items-center gap-2 text-muted-foreground mb-4">
            <MapPin className="w-4 h-4" />
            <span>{currentShift.location}</span>
          </div>

          {/* Checkpoints */}
          <div className="mt-6">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Patrol Checkpoints</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {currentShift.checkpoints.map((checkpoint) => (
                <div
                  key={checkpoint.id}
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
                </div>
              ))}
            </div>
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
            value="2 / 4"
            color="success"
          />
          <StatCard
            icon={<AlertTriangle className="w-6 h-6" />}
            label="Incidents Reported"
            value={1}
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