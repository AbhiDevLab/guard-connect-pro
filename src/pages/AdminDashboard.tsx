import { motion } from "framer-motion";
import { Shield, Users, MapPin, AlertTriangle, TrendingUp, Calendar, FileText, Settings } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { GuardCard, Guard } from "@/components/dashboard/GuardCard";
import { AlertCard, Alert } from "@/components/dashboard/AlertCard";
import { MapView } from "@/components/dashboard/MapView";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const mockGuards: Guard[] = [
  { id: "1", name: "James Wilson", status: "on-patrol", location: "Downtown Office", shift: "6:00 AM - 2:00 PM" },
  { id: "2", name: "Sarah Chen", status: "online", location: "Mall Plaza", shift: "2:00 PM - 10:00 PM" },
  { id: "3", name: "Mike Johnson", status: "break", location: "Tech Park", shift: "10:00 PM - 6:00 AM" },
  { id: "4", name: "Lisa Park", status: "on-patrol", location: "Residential Complex", shift: "6:00 AM - 2:00 PM" },
];

const mockAlerts: Alert[] = [
  { id: "1", type: "error", title: "SOS Alert", message: "Emergency triggered at Downtown Office", time: "2 mins ago" },
  { id: "2", type: "warning", title: "Missed Check-in", message: "Guard Mike Johnson missed checkpoint", time: "15 mins ago" },
  { id: "3", type: "info", title: "New Booking", message: "Client requested guard for Tech Park", time: "30 mins ago", read: true },
];

const AdminDashboard = () => {
  return (
    <DashboardLayout role="admin">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-muted-foreground mt-1">Real-time security operations overview</p>
          </div>
          <div className="flex gap-3">
            <Link to="/admin/guards">
              <Button variant="outline">
                <Users className="w-4 h-4 mr-2" />
                Manage Guards
              </Button>
            </Link>
            <Link to="/admin/reports">
              <Button variant="accent">
                <FileText className="w-4 h-4 mr-2" />
                Generate Report
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            icon={<Shield className="w-6 h-6" />}
            label="Active Guards"
            value={12}
            trend={{ value: 8, isPositive: true }}
            color="success"
          />
          <StatCard
            icon={<Users className="w-6 h-6" />}
            label="Total Clients"
            value={45}
            trend={{ value: 12, isPositive: true }}
            color="primary"
          />
          <StatCard
            icon={<AlertTriangle className="w-6 h-6" />}
            label="Active Alerts"
            value={3}
            trend={{ value: 25, isPositive: false }}
            color="destructive"
          />
          <StatCard
            icon={<TrendingUp className="w-6 h-6" />}
            label="Revenue Today"
            value="$4,250"
            trend={{ value: 18, isPositive: true }}
            color="accent"
          />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Map */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Live Guard Monitoring</h2>
              <Link to="/admin/monitor" className="text-sm text-primary hover:underline">Full Screen</Link>
            </div>
            <MapView guards={mockGuards.map((g, i) => ({ ...g, lat: 0, lng: 0 }))} />
          </div>

          {/* Priority Alerts */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground">Priority Alerts</h2>
              <Link to="/admin/alerts" className="text-sm text-primary hover:underline">View All</Link>
            </div>
            <div className="space-y-3">
              {mockAlerts.map((alert) => (
                <AlertCard key={alert.id} alert={alert} />
              ))}
            </div>
          </div>
        </div>

        {/* Guards Overview */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-foreground">Guards On Duty</h2>
            <Link to="/admin/guards" className="text-sm text-primary hover:underline">Manage All</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockGuards.map((guard) => (
              <GuardCard key={guard.id} guard={guard} />
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="glass-card p-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">Admin Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link to="/admin/guards">
              <Button variant="glass" className="w-full h-20 flex-col gap-2">
                <Users className="w-6 h-6" />
                <span>Add Guard</span>
              </Button>
            </Link>
            <Link to="/admin/shifts">
              <Button variant="glass" className="w-full h-20 flex-col gap-2">
                <Calendar className="w-6 h-6" />
                <span>Assign Shift</span>
              </Button>
            </Link>
            <Link to="/admin/reports">
              <Button variant="glass" className="w-full h-20 flex-col gap-2">
                <FileText className="w-6 h-6" />
                <span>View Reports</span>
              </Button>
            </Link>
            <Link to="/settings">
              <Button variant="glass" className="w-full h-20 flex-col gap-2">
                <Settings className="w-6 h-6" />
                <span>Settings</span>
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default AdminDashboard;