import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { motion } from "framer-motion";
import { 
  Users, 
  Shield, 
  Calendar, 
  AlertTriangle, 
  TrendingUp, 
  MapPin,
  FileText,
  Brain
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export default function AdminDashboard() {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [guards, bookings, incidents, shifts] = await Promise.all([
        supabase.from("guards").select("id, is_available"),
        supabase.from("bookings").select("id, status"),
        supabase.from("incidents").select("id, status"),
        supabase.from("shifts").select("id, status")
      ]);

      return {
        totalGuards: guards.data?.length || 0,
        availableGuards: guards.data?.filter(g => g.is_available).length || 0,
        activeBookings: bookings.data?.filter(b => b.status === "in_progress").length || 0,
        pendingBookings: bookings.data?.filter(b => b.status === "pending").length || 0,
        openIncidents: incidents.data?.filter(i => i.status === "open").length || 0,
        activeShifts: shifts.data?.filter(s => s.status === "active").length || 0,
      };
    }
  });

  const { data: anomalyAlerts } = useQuery({
    queryKey: ["anomaly-alerts"],
    queryFn: async () => {
      const { data } = await supabase
        .from("anomaly_alerts")
        .select("*")
        .eq("status", "new")
        .order("created_at", { ascending: false })
        .limit(5);
      return data || [];
    }
  });

  const statCards = [
    { title: "Total Guards", value: stats?.totalGuards || 0, icon: Shield, color: "text-primary" },
    { title: "Available Guards", value: stats?.availableGuards || 0, icon: Users, color: "text-success" },
    { title: "Active Bookings", value: stats?.activeBookings || 0, icon: Calendar, color: "text-accent" },
    { title: "Open Incidents", value: stats?.openIncidents || 0, icon: AlertTriangle, color: "text-destructive" },
  ];

  const quickLinks = [
    { title: "Guard Management", path: "/admin/guards", icon: Users, description: "Onboard and manage guards" },
    { title: "Analytics", path: "/admin/analytics", icon: TrendingUp, description: "View insights and reports" },
    { title: "Live Monitor", path: "/admin/monitor", icon: MapPin, description: "Track guards in real-time" },
    { title: "Reports", path: "/admin/reports", icon: FileText, description: "Generate and export reports" },
    { title: "AI Alerts", path: "/admin/anomalies", icon: Brain, description: "AI-based anomaly detection" },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage guards, monitor operations, and analyze security data</p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="glass-card">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.title}</p>
                      <p className="text-3xl font-bold text-foreground">{stat.value}</p>
                    </div>
                    <stat.icon className={`w-10 h-10 ${stat.color}`} />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLinks.map((link, index) => (
            <motion.div
              key={link.path}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + index * 0.1 }}
            >
              <Link to={link.path}>
                <Card className="glass-card hover:border-primary/50 transition-all cursor-pointer group">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <link.icon className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">{link.title}</h3>
                        <p className="text-sm text-muted-foreground">{link.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* AI Anomaly Alerts */}
        {anomalyAlerts && anomalyAlerts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <Card className="glass-card border-warning/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-warning">
                  <Brain className="w-5 h-5" />
                  AI Anomaly Alerts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {anomalyAlerts.map((alert: any) => (
                    <div key={alert.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                      <div>
                        <p className="font-medium text-foreground">{alert.alert_type}</p>
                        <p className="text-sm text-muted-foreground">{alert.description}</p>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        alert.severity === "critical" ? "bg-destructive/20 text-destructive" :
                        alert.severity === "high" ? "bg-warning/20 text-warning" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {alert.severity}
                      </span>
                    </div>
                  ))}
                </div>
                <Link to="/admin/anomalies">
                  <Button variant="outline" className="w-full mt-4">View All Alerts</Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}