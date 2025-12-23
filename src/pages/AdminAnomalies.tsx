import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { motion } from "framer-motion";
import { Brain, CheckCircle, AlertTriangle, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";

export default function AdminAnomalies() {
  const queryClient = useQueryClient();

  const { data: alerts, isLoading } = useQuery({
    queryKey: ["anomaly-alerts-all"],
    queryFn: async () => {
      const { data } = await supabase
        .from("anomaly_alerts")
        .select("*, guards(full_name)")
        .order("created_at", { ascending: false });
      return data || [];
    }
  });

  const runAnalysis = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("analyze-anomalies");
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["anomaly-alerts-all"] });
      toast.success(`Analysis complete. ${data.anomaliesFound} anomalies found.`);
    },
    onError: () => toast.error("Failed to run analysis")
  });

  const resolveAlert = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("anomaly_alerts")
        .update({ status: "resolved", resolved_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["anomaly-alerts-all"] });
      toast.success("Alert resolved");
    }
  });

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">AI Anomaly Detection</h1>
            <p className="text-muted-foreground">AI-powered analysis of guard activity patterns</p>
          </div>
          <Button onClick={() => runAnalysis.mutate()} disabled={runAnalysis.isPending} variant="hero">
            <RefreshCw className={`w-4 h-4 mr-2 ${runAnalysis.isPending ? "animate-spin" : ""}`} />
            Run Analysis
          </Button>
        </motion.div>

        <div className="space-y-4">
          {alerts?.map((alert: any) => (
            <Card key={alert.id} className={`glass-card ${alert.status === "new" ? "border-warning/50" : ""}`}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      alert.severity === "critical" ? "bg-destructive/20" : 
                      alert.severity === "high" ? "bg-warning/20" : "bg-primary/20"
                    }`}>
                      <AlertTriangle className={`w-5 h-5 ${
                        alert.severity === "critical" ? "text-destructive" : 
                        alert.severity === "high" ? "text-warning" : "text-primary"
                      }`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">{alert.alert_type}</h3>
                        <Badge variant={alert.status === "new" ? "default" : "secondary"}>{alert.status}</Badge>
                        <Badge variant="outline">{alert.severity}</Badge>
                      </div>
                      <p className="text-muted-foreground">{alert.description}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        {format(new Date(alert.created_at), "PPp")} • Confidence: {((alert.ai_confidence || 0) * 100).toFixed(0)}%
                      </p>
                    </div>
                  </div>
                  {alert.status === "new" && (
                    <Button size="sm" variant="outline" onClick={() => resolveAlert.mutate(alert.id)}>
                      <CheckCircle className="w-4 h-4 mr-1" /> Resolve
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {!isLoading && alerts?.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No anomalies detected. Run an analysis to check for patterns.</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}