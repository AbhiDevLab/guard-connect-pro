import { motion } from "framer-motion";
import { Shield, MapPin, Bell, FileText, Calendar, Clock, LogOut } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { GuardCard, Guard } from "@/components/dashboard/GuardCard";
import { AlertCard, Alert } from "@/components/dashboard/AlertCard";
import { MapView } from "@/components/dashboard/MapView";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const mockGuards: Guard[] = [
  { id: "1", name: "James Wilson", status: "on-patrol", location: "Main Entrance", shift: "6:00 AM - 2:00 PM" },
  { id: "2", name: "Sarah Chen", status: "online", location: "Parking Lot B", shift: "2:00 PM - 10:00 PM" },
];

const mockAlerts: Alert[] = [
  { id: "1", type: "info", title: "Guard Check-in", message: "James Wilson checked in at Main Entrance", time: "5 mins ago" },
  { id: "2", type: "success", title: "Patrol Complete", message: "Morning patrol completed successfully", time: "1 hour ago", read: true },
];

const ClientDashboard = () => {
  const { user, role, loading, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Client';

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Welcome back, {userName}</h1>
            <p className="text-muted-foreground mt-1">Here's your security overview</p>
          </div>
          <Link to="/client/book">
            <Button variant="hero" size="lg">
              <Calendar className="w-5 h-5" />
              Book a Guard
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={<Shield className="w-6 h-6" />}
            label="Active Guards"
            value={2}
            color="success"
          />
          <StatCard
            icon={<MapPin className="w-6 h-6" />}
            label="Locations Covered"
            value={3}
            color="primary"
          />
          <StatCard
            icon={<Bell className="w-6 h-6" />}
            label="Alerts Today"
            value={5}
            trend={{ value: 12, isPositive: false }}
            color="accent"
          />
          <StatCard
            icon={<FileText className="w-6 h-6" />}
            label="Active Bookings"
            value={4}
            color="primary"
          />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map */}
          <div className="lg:col-span-2">
            <h2 className="text-xl font-semibold text-foreground mb-4">Live Guard Locations</h2>
            <MapView guards={mockGuards.map((g, i) => ({ ...g, lat: 0, lng: 0 }))} />
          </div>

          {/* Alerts */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Recent Alerts</h2>
              <Link to="/client/alerts" className="text-sm text-primary hover:underline">View All</Link>
            </div>
            <div className="space-y-3">
              {mockAlerts.map((alert) => (
                <AlertCard key={alert.id} alert={alert} />
              ))}
            </div>
          </div>
        </div>

        {/* Active Guards */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-foreground">Your Guards</h2>
            <Link to="/client/tracking" className="text-sm text-primary hover:underline">Track All</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockGuards.map((guard) => (
              <GuardCard key={guard.id} guard={guard} />
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="glass-card p-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link to="/client/book">
              <Button variant="glass" className="w-full h-20 flex-col gap-2">
                <Calendar className="w-6 h-6" />
                <span>Book Guard</span>
              </Button>
            </Link>
            <Link to="/client/tracking">
              <Button variant="glass" className="w-full h-20 flex-col gap-2">
                <MapPin className="w-6 h-6" />
                <span>Track Guards</span>
              </Button>
            </Link>
            <Link to="/client/history">
              <Button variant="glass" className="w-full h-20 flex-col gap-2">
                <FileText className="w-6 h-6" />
                <span>View History</span>
              </Button>
            </Link>
            <Link to="/client/chat">
              <Button variant="glass" className="w-full h-20 flex-col gap-2">
                <Clock className="w-6 h-6" />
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