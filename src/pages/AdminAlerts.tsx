import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  AlertTriangle, 
  Bell, 
  CheckCircle, 
  MapPin,
  Clock,
  Phone,
  User,
  Brain
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";

export default function AdminAlerts() {
  const queryClient = useQueryClient();

  // Fetch SOS alerts
  const { data: sosAlerts = [], isLoading: loadingSOS } = useQuery({
    queryKey: ["admin-sos-alerts-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sos_alerts")
        .select(`
          *,
          guards(id, full_name, phone, avatar_url),
          bookings(id, location_address, client_id)
        `)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    }
  });

  // Fetch anomaly alerts
  const { data: anomalyAlerts = [], isLoading: loadingAnomalies } = useQuery({
    queryKey: ["admin-anomaly-alerts-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anomaly_alerts")
        .select(`
          *,
          guards(full_name),
          bookings(location_address)
        `)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    }
  });

  // Fetch incidents
  const { data: incidents = [], isLoading: loadingIncidents } = useQuery({
    queryKey: ["admin-incidents-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("incidents")
        .select(`
          *,
          guards(full_name)
        `)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    }
  });

  // Resolve SOS alert mutation
  const resolveSOS = useMutation({
    mutationFn: async (alertId: string) => {
      const { error } = await supabase
        .from("sos_alerts")
        .update({ status: "resolved", resolved_at: new Date().toISOString() })
        .eq("id", alertId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sos-alerts-all"] });
      toast.success("SOS alert marked as resolved");
    },
    onError: () => {
      toast.error("Failed to resolve alert");
    }
  });

  // Resolve anomaly alert mutation
  const resolveAnomaly = useMutation({
    mutationFn: async (alertId: string) => {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("anomaly_alerts")
        .update({ 
          status: "resolved", 
          resolved_at: new Date().toISOString(),
          resolved_by: userData.user?.id
        })
        .eq("id", alertId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-anomaly-alerts-all"] });
      toast.success("Anomaly alert resolved");
    },
    onError: () => {
      toast.error("Failed to resolve alert");
    }
  });

  // Update incident status
  const updateIncident = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("incidents")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-incidents-all"] });
      toast.success("Incident status updated");
    }
  });

  const activeSOS = sosAlerts.filter(a => a.status === "active");
  const newAnomalies = anomalyAlerts.filter(a => a.status === "new");
  const openIncidents = incidents.filter(i => i.status === "open");

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "bg-destructive/20 text-destructive border-destructive/30";
      case "high": return "bg-warning/20 text-warning border-warning/30";
      case "medium": return "bg-accent/20 text-accent border-accent/30";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold text-foreground mb-2">Alert Center</h1>
          <p className="text-muted-foreground">Manage SOS alerts, anomalies, and incidents</p>
        </motion.div>

        {/* Active SOS Banner */}
        {activeSOS.length > 0 && (
          <Card className="glass-card border-destructive bg-destructive/10 animate-pulse">
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-8 h-8 text-destructive" />
                <div>
                  <p className="font-bold text-destructive text-lg">
                    {activeSOS.length} Active SOS Alert{activeSOS.length > 1 ? "s" : ""}
                  </p>
                  <p className="text-sm text-destructive/80">Immediate attention required</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className={`glass-card ${activeSOS.length > 0 ? "border-destructive" : ""}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active SOS</p>
                  <p className="text-2xl font-bold text-destructive">{activeSOS.length}</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-destructive" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">New Anomalies</p>
                  <p className="text-2xl font-bold text-warning">{newAnomalies.length}</p>
                </div>
                <Brain className="w-8 h-8 text-warning" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Open Incidents</p>
                  <p className="text-2xl font-bold text-accent">{openIncidents.length}</p>
                </div>
                <Bell className="w-8 h-8 text-accent" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Resolved</p>
                  <p className="text-2xl font-bold text-success">
                    {sosAlerts.filter(a => a.status === "resolved").length + 
                     anomalyAlerts.filter(a => a.status === "resolved").length}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-success" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="sos" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="sos" className="gap-2">
              <AlertTriangle className="w-4 h-4" />
              SOS Alerts
              {activeSOS.length > 0 && (
                <Badge variant="destructive" className="ml-1">{activeSOS.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="anomalies" className="gap-2">
              <Brain className="w-4 h-4" />
              Anomalies
              {newAnomalies.length > 0 && (
                <Badge className="ml-1 bg-warning text-warning-foreground">{newAnomalies.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="incidents" className="gap-2">
              <Bell className="w-4 h-4" />
              Incidents
              {openIncidents.length > 0 && (
                <Badge variant="secondary" className="ml-1">{openIncidents.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* SOS Alerts Tab */}
          <TabsContent value="sos">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>SOS Alerts</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingSOS ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                ) : sosAlerts.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No SOS alerts</p>
                ) : (
                  <div className="space-y-4">
                    {sosAlerts.map((alert: any) => (
                      <div 
                        key={alert.id}
                        className={`p-4 rounded-lg border ${
                          alert.status === "active" 
                            ? "bg-destructive/10 border-destructive" 
                            : "bg-secondary/50 border-border"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              alert.status === "active" ? "bg-destructive/20" : "bg-muted"
                            }`}>
                              <AlertTriangle className={`w-5 h-5 ${
                                alert.status === "active" ? "text-destructive" : "text-muted-foreground"
                              }`} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold">
                                  {alert.guards?.full_name || "Unknown Guard"}
                                </p>
                                <Badge variant={alert.status === "active" ? "destructive" : "secondary"}>
                                  {alert.status}
                                </Badge>
                              </div>
                              {alert.message && (
                                <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                              )}
                              <div className="flex flex-wrap gap-4 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {format(new Date(alert.created_at), "MMM d, h:mm a")}
                                </span>
                                {alert.lat && alert.lng && (
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-3 h-3" />
                                    {Number(alert.lat).toFixed(4)}, {Number(alert.lng).toFixed(4)}
                                  </span>
                                )}
                                {alert.guards?.phone && (
                                  <span className="flex items-center gap-1">
                                    <Phone className="w-3 h-3" />
                                    {alert.guards.phone}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {alert.status === "active" && (
                            <Button 
                              size="sm" 
                              onClick={() => resolveSOS.mutate(alert.id)}
                              disabled={resolveSOS.isPending}
                            >
                              Resolve
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Anomalies Tab */}
          <TabsContent value="anomalies">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>AI Anomaly Alerts</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAnomalies ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                ) : anomalyAlerts.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No anomaly alerts</p>
                ) : (
                  <div className="space-y-4">
                    {anomalyAlerts.map((alert: any) => (
                      <div 
                        key={alert.id}
                        className="p-4 rounded-lg bg-secondary/50 border border-border"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center">
                              <Brain className="w-5 h-5 text-warning" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold">{alert.alert_type}</p>
                                <Badge className={getSeverityColor(alert.severity)}>
                                  {alert.severity}
                                </Badge>
                                <Badge variant={alert.status === "new" ? "default" : "secondary"}>
                                  {alert.status}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">{alert.description}</p>
                              <div className="flex flex-wrap gap-4 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {format(new Date(alert.created_at), "MMM d, h:mm a")}
                                </span>
                                {alert.guards?.full_name && (
                                  <span className="flex items-center gap-1">
                                    <User className="w-3 h-3" />
                                    {alert.guards.full_name}
                                  </span>
                                )}
                                {alert.ai_confidence && (
                                  <span>Confidence: {(Number(alert.ai_confidence) * 100).toFixed(0)}%</span>
                                )}
                              </div>
                            </div>
                          </div>
                          {alert.status === "new" && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => resolveAnomaly.mutate(alert.id)}
                              disabled={resolveAnomaly.isPending}
                            >
                              Dismiss
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Incidents Tab */}
          <TabsContent value="incidents">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Incident Reports</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingIncidents ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                ) : incidents.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No incidents reported</p>
                ) : (
                  <div className="space-y-4">
                    {incidents.map((incident: any) => (
                      <div 
                        key={incident.id}
                        className="p-4 rounded-lg bg-secondary/50 border border-border"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold">{incident.title}</p>
                              <Badge className={getSeverityColor(incident.severity)}>
                                {incident.severity}
                              </Badge>
                              <Badge variant={
                                incident.status === "open" ? "default" :
                                incident.status === "resolved" ? "secondary" : "outline"
                              }>
                                {incident.status}
                              </Badge>
                              <Badge variant="outline">{incident.incident_type}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-2">{incident.description}</p>
                            <div className="flex flex-wrap gap-4 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {format(new Date(incident.created_at), "MMM d, h:mm a")}
                              </span>
                              {incident.guards?.full_name && (
                                <span className="flex items-center gap-1">
                                  <User className="w-3 h-3" />
                                  {incident.guards.full_name}
                                </span>
                              )}
                              {incident.location_description && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {incident.location_description}
                                </span>
                              )}
                            </div>
                          </div>
                          {incident.status === "open" && (
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => updateIncident.mutate({ id: incident.id, status: "investigating" })}
                              >
                                Investigate
                              </Button>
                              <Button 
                                size="sm"
                                onClick={() => updateIncident.mutate({ id: incident.id, status: "resolved" })}
                              >
                                Resolve
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
