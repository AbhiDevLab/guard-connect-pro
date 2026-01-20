import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { 
  Calendar, Clock, MapPin, CheckCircle, XCircle, 
  Play, Square, Loader2, Filter, ChevronDown 
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useShifts } from "@/hooks/useShifts";
import { format, formatDistanceToNow } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const GuardShifts = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { shifts, activeShift, loading, checkIn, checkOut } = useShifts();
  const [filter, setFilter] = useState<string>("all");
  const [expandedShift, setExpandedShift] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  const filteredShifts = shifts.filter(shift => {
    if (filter === "all") return true;
    return shift.status === filter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-success/20 text-success border-success/30">Active</Badge>;
      case "completed":
        return <Badge className="bg-primary/20 text-primary border-primary/30">Completed</Badge>;
      case "scheduled":
        return <Badge className="bg-warning/20 text-warning border-warning/30">Scheduled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const totalHours = shifts
    .filter(s => s.status === "completed")
    .reduce((acc, s) => acc + (s.total_hours || 0), 0);

  const completedShifts = shifts.filter(s => s.status === "completed").length;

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
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">My Shifts</h1>
            <p className="text-muted-foreground mt-1">
              Manage and track all your shifts
            </p>
          </div>
          <div className="flex gap-3">
            {!activeShift ? (
              <Button onClick={() => checkIn()} disabled={loading}>
                <Play className="w-4 h-4 mr-2" />
                Start Shift
              </Button>
            ) : (
              <Button variant="outline" onClick={() => checkOut()} disabled={loading}>
                <Square className="w-4 h-4 mr-2" />
                End Shift
              </Button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass-card p-4">
            <p className="text-sm text-muted-foreground">Total Shifts</p>
            <p className="text-2xl font-bold text-foreground">{shifts.length}</p>
          </div>
          <div className="glass-card p-4">
            <p className="text-sm text-muted-foreground">Completed</p>
            <p className="text-2xl font-bold text-success">{completedShifts}</p>
          </div>
          <div className="glass-card p-4">
            <p className="text-sm text-muted-foreground">Total Hours</p>
            <p className="text-2xl font-bold text-primary">{totalHours.toFixed(1)}h</p>
          </div>
          <div className="glass-card p-4">
            <p className="text-sm text-muted-foreground">Status</p>
            <p className="text-2xl font-bold text-foreground">
              {activeShift ? "On Duty" : "Off Duty"}
            </p>
          </div>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-muted-foreground" />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter shifts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Shifts</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Shifts List */}
        <div className="space-y-4">
          {filteredShifts.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No shifts found</p>
              <Button className="mt-4" onClick={() => checkIn()}>
                <Play className="w-4 h-4 mr-2" />
                Start Your First Shift
              </Button>
            </div>
          ) : (
            filteredShifts.map((shift) => (
              <Collapsible
                key={shift.id}
                open={expandedShift === shift.id}
                onOpenChange={() => setExpandedShift(expandedShift === shift.id ? null : shift.id)}
              >
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-card overflow-hidden"
                >
                  <CollapsibleTrigger className="w-full">
                    <div className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center",
                          shift.status === "active" ? "bg-success/10" : 
                          shift.status === "completed" ? "bg-primary/10" : "bg-muted"
                        )}>
                          {shift.status === "active" ? (
                            <CheckCircle className="w-6 h-6 text-success" />
                          ) : shift.status === "completed" ? (
                            <Clock className="w-6 h-6 text-primary" />
                          ) : (
                            <Calendar className="w-6 h-6 text-muted-foreground" />
                          )}
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-foreground">
                            {shift.check_in_time 
                              ? format(new Date(shift.check_in_time), "EEEE, MMM d, yyyy")
                              : "Scheduled Shift"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {shift.check_in_time && format(new Date(shift.check_in_time), "h:mm a")}
                            {shift.check_out_time && ` - ${format(new Date(shift.check_out_time), "h:mm a")}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {getStatusBadge(shift.status)}
                        {shift.total_hours && (
                          <span className="text-sm font-medium text-muted-foreground hidden sm:block">
                            {shift.total_hours.toFixed(1)}h
                          </span>
                        )}
                        <ChevronDown className={cn(
                          "w-5 h-5 text-muted-foreground transition-transform",
                          expandedShift === shift.id && "rotate-180"
                        )} />
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <div className="px-4 pb-4 pt-2 border-t border-border space-y-4">
                      {shift.booking && (
                        <div className="flex items-start gap-3">
                          <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {shift.booking.location_address}
                            </p>
                            <p className="text-xs text-muted-foreground capitalize">
                              {shift.booking.service_type} Security
                            </p>
                          </div>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Check In</p>
                          <p className="font-medium text-foreground">
                            {shift.check_in_time 
                              ? format(new Date(shift.check_in_time), "h:mm a")
                              : "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Check Out</p>
                          <p className="font-medium text-foreground">
                            {shift.check_out_time 
                              ? format(new Date(shift.check_out_time), "h:mm a")
                              : shift.status === "active" ? "Ongoing" : "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Duration</p>
                          <p className="font-medium text-foreground">
                            {shift.total_hours 
                              ? `${shift.total_hours.toFixed(1)} hours`
                              : shift.status === "active" 
                                ? formatDistanceToNow(new Date(shift.check_in_time!))
                                : "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Created</p>
                          <p className="font-medium text-foreground">
                            {formatDistanceToNow(new Date(shift.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>

                      {shift.notes && (
                        <div className="pt-2 border-t border-border">
                          <p className="text-sm text-muted-foreground">Notes</p>
                          <p className="text-sm text-foreground">{shift.notes}</p>
                        </div>
                      )}

                      {shift.status === "active" && (
                        <Button 
                          variant="outline" 
                          className="w-full" 
                          onClick={() => checkOut()}
                        >
                          <Square className="w-4 h-4 mr-2" />
                          End This Shift
                        </Button>
                      )}
                    </div>
                  </CollapsibleContent>
                </motion.div>
              </Collapsible>
            ))
          )}
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default GuardShifts;