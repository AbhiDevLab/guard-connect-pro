import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { 
  AlertTriangle, Camera, Clock, MapPin, 
  Filter, Loader2, Shield
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { format, formatDistanceToNow } from "date-fns";
import { IncidentReportDialog } from "@/components/guard/IncidentReportDialog";
import { useShifts } from "@/hooks/useShifts";
import { useSignedUrls } from "@/hooks/useSignedUrls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Incident {
  id: string;
  guard_id: string;
  booking_id: string | null;
  shift_id: string | null;
  incident_type: string;
  severity: string;
  title: string;
  description: string;
  location_description: string | null;
  lat: number | null;
  lng: number | null;
  photo_urls: string[] | null;
  status: string;
  created_at: string;
}

const GuardIncidents = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { guardId, activeShift } = useShifts();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [activeBooking, setActiveBooking] = useState<any>(null);

  // Get signed URLs for selected incident photos
  const { signedUrls, getSignedUrl } = useSignedUrls(
    'incidents',
    selectedIncident?.photo_urls || []
  );

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  // Fetch incidents
  useEffect(() => {
    async function fetchIncidents() {
      if (!guardId) return;
      setLoading(true);

      const { data, error } = await supabase
        .from('incidents')
        .select('*')
        .eq('guard_id', guardId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error("Error fetching incidents:", error);
      } else {
        setIncidents(data || []);
      }
      setLoading(false);
    }

    fetchIncidents();
  }, [guardId]);

  // Fetch active booking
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

  const filteredIncidents = incidents.filter(incident => {
    if (filter === "all") return true;
    if (filter === "severity") return incident.severity === "critical" || incident.severity === "high";
    return incident.status === filter;
  });

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Critical</Badge>;
      case "high":
        return <Badge className="bg-warning/20 text-warning border-warning/30">High</Badge>;
      case "medium":
        return <Badge className="bg-accent/20 text-accent border-accent/30">Medium</Badge>;
      case "low":
        return <Badge className="bg-primary/20 text-primary border-primary/30">Low</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return <Badge variant="outline" className="border-warning/50 text-warning">Open</Badge>;
      case "investigating":
        return <Badge variant="outline" className="border-accent/50 text-accent">Investigating</Badge>;
      case "resolved":
        return <Badge variant="outline" className="border-success/50 text-success">Resolved</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "security_breach":
        return <Shield className="w-5 h-5 text-destructive" />;
      case "suspicious_activity":
        return <AlertTriangle className="w-5 h-5 text-warning" />;
      default:
        return <AlertTriangle className="w-5 h-5 text-muted-foreground" />;
    }
  };

  if (authLoading || loading) {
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
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Incidents</h1>
            <p className="text-muted-foreground mt-1">
              View and report security incidents
            </p>
          </div>
          <IncidentReportDialog
            guardId={guardId}
            bookingId={activeBooking?.id}
            shiftId={activeShift?.id}
            trigger={
              <Button>
                <Camera className="w-4 h-4 mr-2" />
                Report Incident
              </Button>
            }
          />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass-card p-4">
            <p className="text-sm text-muted-foreground">Total Incidents</p>
            <p className="text-2xl font-bold text-foreground">{incidents.length}</p>
          </div>
          <div className="glass-card p-4">
            <p className="text-sm text-muted-foreground">Open</p>
            <p className="text-2xl font-bold text-warning">
              {incidents.filter(i => i.status === "open").length}
            </p>
          </div>
          <div className="glass-card p-4">
            <p className="text-sm text-muted-foreground">Critical</p>
            <p className="text-2xl font-bold text-destructive">
              {incidents.filter(i => i.severity === "critical").length}
            </p>
          </div>
          <div className="glass-card p-4">
            <p className="text-sm text-muted-foreground">Resolved</p>
            <p className="text-2xl font-bold text-success">
              {incidents.filter(i => i.status === "resolved").length}
            </p>
          </div>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-muted-foreground" />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter incidents" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Incidents</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="investigating">Investigating</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="severity">High Priority</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Incidents List */}
        <div className="space-y-4">
          {filteredIncidents.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Shield className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No incidents found</p>
              <p className="text-sm text-muted-foreground mt-2">
                All clear! No incidents have been reported.
              </p>
            </div>
          ) : (
            filteredIncidents.map((incident, index) => (
              <motion.div
                key={incident.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="glass-card p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => setSelectedIncident(incident)}
              >
                <div className="flex items-start gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0",
                    incident.severity === "critical" ? "bg-destructive/10" :
                    incident.severity === "high" ? "bg-warning/10" : "bg-muted"
                  )}>
                    {getTypeIcon(incident.incident_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-foreground">{incident.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {incident.description}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        {getSeverityBadge(incident.severity)}
                        {getStatusBadge(incident.status)}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(incident.created_at), { addSuffix: true })}
                      </span>
                      {incident.location_description && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {incident.location_description}
                        </span>
                      )}
                      {incident.photo_urls && incident.photo_urls.length > 0 && (
                        <span className="flex items-center gap-1">
                          <Camera className="w-3 h-3" />
                          {incident.photo_urls.length} photo(s)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Incident Detail Dialog */}
        <Dialog open={!!selectedIncident} onOpenChange={() => setSelectedIncident(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            {selectedIncident && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    {getTypeIcon(selectedIncident.incident_type)}
                    <span>{selectedIncident.title}</span>
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-6 pt-4">
                  {/* Status & Severity */}
                  <div className="flex flex-wrap gap-2">
                    {getSeverityBadge(selectedIncident.severity)}
                    {getStatusBadge(selectedIncident.status)}
                    <Badge variant="outline" className="capitalize">
                      {selectedIncident.incident_type.replace("_", " ")}
                    </Badge>
                  </div>

                  {/* Description */}
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Description</h4>
                    <p className="text-foreground">{selectedIncident.description}</p>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">Reported</h4>
                      <p className="text-foreground">
                        {format(new Date(selectedIncident.created_at), "PPpp")}
                      </p>
                    </div>
                    {selectedIncident.location_description && (
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">Location</h4>
                        <p className="text-foreground">{selectedIncident.location_description}</p>
                      </div>
                    )}
                    {selectedIncident.lat && selectedIncident.lng && (
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-1">Coordinates</h4>
                        <p className="text-foreground text-sm">
                          {selectedIncident.lat.toFixed(6)}, {selectedIncident.lng.toFixed(6)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Photos */}
                  {selectedIncident.photo_urls && selectedIncident.photo_urls.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Photos</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {selectedIncident.photo_urls.map((path, idx) => {
                          const url = getSignedUrl(path);
                          if (!url) return null;
                          return (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="aspect-square rounded-lg overflow-hidden bg-muted hover:opacity-80 transition-opacity"
                            >
                              <img
                                src={url}
                                alt={`Incident photo ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </motion.div>
    </DashboardLayout>
  );
};

export default GuardIncidents;