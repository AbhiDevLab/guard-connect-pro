import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { motion } from "framer-motion";
import { 
  TrendingUp, 
  Users, 
  DollarSign, 
  Calendar,
  AlertTriangle,
  Clock
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { format, subDays, startOfDay } from "date-fns";

const COLORS = ["hsl(38, 85%, 50%)", "hsl(195, 55%, 32%)", "hsl(142, 76%, 36%)", "hsl(0, 72%, 51%)"];

export default function AdminAnalytics() {
  const { data: bookingStats } = useQuery({
    queryKey: ["booking-stats"],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30).toISOString();
      const { data } = await supabase
        .from("bookings")
        .select("created_at, status, total_amount, service_type")
        .gte("created_at", thirtyDaysAgo);
      
      // Group by date
      const byDate: Record<string, { date: string; bookings: number; revenue: number }> = {};
      
      for (let i = 0; i < 30; i++) {
        const date = format(subDays(new Date(), 29 - i), "MMM dd");
        byDate[date] = { date, bookings: 0, revenue: 0 };
      }
      
      data?.forEach(booking => {
        const date = format(new Date(booking.created_at), "MMM dd");
        if (byDate[date]) {
          byDate[date].bookings++;
          byDate[date].revenue += Number(booking.total_amount) || 0;
        }
      });

      // Service type distribution
      const serviceTypes: Record<string, number> = {};
      data?.forEach(booking => {
        serviceTypes[booking.service_type] = (serviceTypes[booking.service_type] || 0) + 1;
      });

      return {
        timeline: Object.values(byDate),
        serviceDistribution: Object.entries(serviceTypes).map(([name, value]) => ({ name, value })),
        totalBookings: data?.length || 0,
        totalRevenue: data?.reduce((sum, b) => sum + (Number(b.total_amount) || 0), 0) || 0,
        completedBookings: data?.filter(b => b.status === "completed").length || 0
      };
    }
  });

  const { data: incidentStats } = useQuery({
    queryKey: ["incident-stats"],
    queryFn: async () => {
      const { data } = await supabase
        .from("incidents")
        .select("severity, status, created_at");
      
      const bySeverity: Record<string, number> = {};
      data?.forEach(incident => {
        bySeverity[incident.severity] = (bySeverity[incident.severity] || 0) + 1;
      });

      return {
        total: data?.length || 0,
        open: data?.filter(i => i.status === "open").length || 0,
        bySeverity: Object.entries(bySeverity).map(([name, value]) => ({ name, value }))
      };
    }
  });

  const { data: guardStats } = useQuery({
    queryKey: ["guard-stats"],
    queryFn: async () => {
      const { data: guards } = await supabase.from("guards").select("*");
      const { data: shifts } = await supabase
        .from("shifts")
        .select("total_hours")
        .not("total_hours", "is", null);
      
      const totalHours = shifts?.reduce((sum, s) => sum + (Number(s.total_hours) || 0), 0) || 0;
      
      return {
        total: guards?.length || 0,
        available: guards?.filter(g => g.is_available).length || 0,
        avgRating: guards?.reduce((sum, g) => sum + (g.rating || 5), 0) / (guards?.length || 1),
        totalHoursWorked: totalHours
      };
    }
  });

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold text-foreground mb-2">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Insights and metrics for your security operations</p>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Revenue"
            value={`$${(bookingStats?.totalRevenue || 0).toLocaleString()}`}
            icon={DollarSign}
            subtitle="Last 30 days"
            delay={0}
          />
          <MetricCard
            title="Total Bookings"
            value={bookingStats?.totalBookings || 0}
            icon={Calendar}
            subtitle="Last 30 days"
            delay={0.1}
          />
          <MetricCard
            title="Active Guards"
            value={guardStats?.available || 0}
            icon={Users}
            subtitle={`of ${guardStats?.total || 0} total`}
            delay={0.2}
          />
          <MetricCard
            title="Open Incidents"
            value={incidentStats?.open || 0}
            icon={AlertTriangle}
            subtitle={`of ${incidentStats?.total || 0} total`}
            delay={0.3}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Bookings Timeline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  Booking Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={bookingStats?.timeline || []}>
                      <defs>
                        <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(38, 85%, 50%)" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="hsl(38, 85%, 50%)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(30, 12%, 20%)" />
                      <XAxis dataKey="date" stroke="hsl(35, 15%, 55%)" fontSize={12} />
                      <YAxis stroke="hsl(35, 15%, 55%)" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: "hsl(30, 12%, 12%)", 
                          border: "1px solid hsl(30, 12%, 20%)",
                          borderRadius: "8px"
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="bookings" 
                        stroke="hsl(38, 85%, 50%)" 
                        fillOpacity={1} 
                        fill="url(#colorBookings)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Service Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Service Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={bookingStats?.serviceDistribution || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {bookingStats?.serviceDistribution?.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-4 mt-4">
                  {bookingStats?.serviceDistribution?.map((entry, index) => (
                    <div key={entry.name} className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="text-sm text-muted-foreground capitalize">{entry.name}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Incidents by Severity */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Incidents by Severity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={incidentStats?.bySeverity || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(30, 12%, 20%)" />
                      <XAxis dataKey="name" stroke="hsl(35, 15%, 55%)" fontSize={12} />
                      <YAxis stroke="hsl(35, 15%, 55%)" fontSize={12} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: "hsl(30, 12%, 12%)", 
                          border: "1px solid hsl(30, 12%, 20%)",
                          borderRadius: "8px"
                        }}
                      />
                      <Bar dataKey="value" fill="hsl(38, 85%, 50%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Guard Performance */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Guard Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
                    <div className="flex items-center gap-3">
                      <Users className="w-8 h-8 text-primary" />
                      <div>
                        <p className="text-sm text-muted-foreground">Total Guards</p>
                        <p className="text-2xl font-bold">{guardStats?.total || 0}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
                    <div className="flex items-center gap-3">
                      <Clock className="w-8 h-8 text-accent" />
                      <div>
                        <p className="text-sm text-muted-foreground">Total Hours Worked</p>
                        <p className="text-2xl font-bold">{guardStats?.totalHoursWorked?.toFixed(1) || 0}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
                    <div className="flex items-center gap-3">
                      <TrendingUp className="w-8 h-8 text-success" />
                      <div>
                        <p className="text-sm text-muted-foreground">Average Rating</p>
                        <p className="text-2xl font-bold">{guardStats?.avgRating?.toFixed(1) || "5.0"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function MetricCard({ 
  title, 
  value, 
  icon: Icon, 
  subtitle, 
  delay 
}: { 
  title: string; 
  value: string | number; 
  icon: any; 
  subtitle: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <Card className="glass-card">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">{title}</p>
              <p className="text-2xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Icon className="w-6 h-6 text-primary" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}