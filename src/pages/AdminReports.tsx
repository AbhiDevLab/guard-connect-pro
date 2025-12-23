import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { motion } from "framer-motion";
import { useState } from "react";
import { 
  FileText, 
  Download, 
  Calendar,
  Filter,
  Users,
  AlertTriangle,
  Clock,
  MapPin
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, subDays } from "date-fns";
import { toast } from "sonner";

type ReportType = "attendance" | "incidents" | "patrols" | "bookings";

export default function AdminReports() {
  const [reportType, setReportType] = useState<ReportType>("attendance");
  const [dateRange, setDateRange] = useState("30");

  const { data: reportData, isLoading } = useQuery({
    queryKey: ["report-data", reportType, dateRange],
    queryFn: async () => {
      const startDate = subDays(new Date(), parseInt(dateRange)).toISOString();
      
      switch (reportType) {
        case "attendance":
          const { data: shifts } = await supabase
            .from("shifts")
            .select("*, guards(full_name), bookings(location_address)")
            .gte("created_at", startDate)
            .order("created_at", { ascending: false });
          return shifts || [];
        
        case "incidents":
          const { data: incidents } = await supabase
            .from("incidents")
            .select("*, guards(full_name)")
            .gte("created_at", startDate)
            .order("created_at", { ascending: false });
          return incidents || [];
        
        case "patrols":
          const { data: checkpoints } = await supabase
            .from("patrol_checkpoints")
            .select("*, guards(full_name)")
            .gte("created_at", startDate)
            .order("created_at", { ascending: false });
          return checkpoints || [];
        
        case "bookings":
          const { data: bookings } = await supabase
            .from("bookings")
            .select("*, guards(full_name)")
            .gte("created_at", startDate)
            .order("created_at", { ascending: false });
          return bookings || [];
        
        default:
          return [];
      }
    }
  });

  const handleExport = () => {
    if (!reportData || reportData.length === 0) {
      toast.error("No data to export");
      return;
    }

    const headers = Object.keys(reportData[0]).filter(k => k !== "guards" && k !== "bookings");
    const csvContent = [
      headers.join(","),
      ...reportData.map((row: any) => 
        headers.map(h => {
          const val = row[h];
          if (typeof val === "object") return JSON.stringify(val);
          return `"${String(val || "").replace(/"/g, '""')}"`;
        }).join(",")
      )
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType}-report-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success("Report exported successfully");
  };

  const reportTypes = [
    { value: "attendance", label: "Attendance Report", icon: Clock, description: "Guard check-in/out times and hours worked" },
    { value: "incidents", label: "Incident Report", icon: AlertTriangle, description: "Security incidents and resolutions" },
    { value: "patrols", label: "Patrol Report", icon: MapPin, description: "Checkpoint completions and patrol logs" },
    { value: "bookings", label: "Booking Report", icon: Calendar, description: "All bookings and their statuses" },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold text-foreground mb-2">Report Generation</h1>
          <p className="text-muted-foreground">Generate and export operational reports</p>
        </motion.div>

        {/* Report Type Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {reportTypes.map((type, index) => (
            <motion.div
              key={type.value}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card 
                className={`glass-card cursor-pointer transition-all ${
                  reportType === type.value ? "border-primary" : "hover:border-primary/50"
                }`}
                onClick={() => setReportType(type.value as ReportType)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-2">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      reportType === type.value ? "bg-primary text-primary-foreground" : "bg-primary/10"
                    }`}>
                      <type.icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-semibold">{type.label}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">{type.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Filters and Export */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Filter className="w-5 h-5" />
                  Report Settings
                </span>
                <Button onClick={handleExport} variant="hero">
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <div className="w-48">
                  <label className="text-sm text-muted-foreground mb-2 block">Date Range</label>
                  <Select value={dateRange} onValueChange={setDateRange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">Last 7 days</SelectItem>
                      <SelectItem value="30">Last 30 days</SelectItem>
                      <SelectItem value="90">Last 90 days</SelectItem>
                      <SelectItem value="365">Last year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Report Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Report Preview ({reportData?.length || 0} records)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading report data...</div>
              ) : reportData && reportData.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        {reportType === "attendance" && (
                          <>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Guard</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Check In</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Check Out</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Hours</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                          </>
                        )}
                        {reportType === "incidents" && (
                          <>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Title</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Guard</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Severity</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                          </>
                        )}
                        {reportType === "patrols" && (
                          <>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Checkpoint</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Guard</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Completed</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Notes</th>
                          </>
                        )}
                        {reportType === "bookings" && (
                          <>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Location</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Service</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Amount</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.slice(0, 10).map((row: any, index: number) => (
                        <tr key={row.id || index} className="border-b border-border/50">
                          {reportType === "attendance" && (
                            <>
                              <td className="py-3 px-4">{row.guards?.full_name || "N/A"}</td>
                              <td className="py-3 px-4">{row.check_in_time ? format(new Date(row.check_in_time), "PPp") : "-"}</td>
                              <td className="py-3 px-4">{row.check_out_time ? format(new Date(row.check_out_time), "PPp") : "-"}</td>
                              <td className="py-3 px-4">{row.total_hours?.toFixed(1) || "-"}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-1 rounded text-xs ${
                                  row.status === "completed" ? "bg-success/20 text-success" : "bg-primary/20 text-primary"
                                }`}>
                                  {row.status}
                                </span>
                              </td>
                            </>
                          )}
                          {reportType === "incidents" && (
                            <>
                              <td className="py-3 px-4">{row.title}</td>
                              <td className="py-3 px-4">{row.guards?.full_name || "N/A"}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-1 rounded text-xs ${
                                  row.severity === "high" ? "bg-destructive/20 text-destructive" : 
                                  row.severity === "medium" ? "bg-warning/20 text-warning" : 
                                  "bg-muted text-muted-foreground"
                                }`}>
                                  {row.severity}
                                </span>
                              </td>
                              <td className="py-3 px-4">{row.status}</td>
                              <td className="py-3 px-4">{format(new Date(row.created_at), "PP")}</td>
                            </>
                          )}
                          {reportType === "patrols" && (
                            <>
                              <td className="py-3 px-4">{row.name}</td>
                              <td className="py-3 px-4">{row.guards?.full_name || "N/A"}</td>
                              <td className="py-3 px-4">{row.completed_at ? format(new Date(row.completed_at), "PPp") : "Pending"}</td>
                              <td className="py-3 px-4 text-sm text-muted-foreground">{row.notes || "-"}</td>
                            </>
                          )}
                          {reportType === "bookings" && (
                            <>
                              <td className="py-3 px-4">{row.location_address}</td>
                              <td className="py-3 px-4 capitalize">{row.service_type}</td>
                              <td className="py-3 px-4">{format(new Date(row.scheduled_date), "PP")}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-1 rounded text-xs ${
                                  row.status === "completed" ? "bg-success/20 text-success" : 
                                  row.status === "in_progress" ? "bg-primary/20 text-primary" : 
                                  "bg-muted text-muted-foreground"
                                }`}>
                                  {row.status}
                                </span>
                              </td>
                              <td className="py-3 px-4">${row.total_amount || 0}</td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {reportData.length > 10 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Showing 10 of {reportData.length} records. Export to see all.
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No data found for the selected report type and date range.
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}