import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { 
  MapPin, CheckCircle, Target, 
  Navigation, Loader2, Plus
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useShifts } from "@/hooks/useShifts";
import { GPSTrackingWidget } from "@/components/guard/GPSTrackingWidget";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const GuardPatrol = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { activeShift, checkpoints, loading, guardId, completeCheckpoint, refetch } = useShifts();
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [addingCheckpoint, setAddingCheckpoint] = useState(false);
  const [newCheckpointName, setNewCheckpointName] = useState("");
  const [checkpointNotes, setCheckpointNotes] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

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

  const completedCount = checkpoints.filter(cp => cp.completed_at).length;
  const progressPercentage = checkpoints.length > 0 
    ? (completedCount / checkpoints.length) * 100 
    : 0;

  const handleCompleteCheckpoint = async (checkpointId: string, notes?: string) => {
    await completeCheckpoint(checkpointId, notes);
  };

  const addNewCheckpoint = async () => {
    if (!activeShift || !guardId || !newCheckpointName.trim()) {
      toast.error("Please enter a checkpoint name");
      return;
    }

    setAddingCheckpoint(true);

    try {
      // Get current location
      let lat: number | null = null;
      let lng: number | null = null;
      
      if (navigator.geolocation) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
        }).catch(() => null);
        
        if (position) {
          lat = position.coords.latitude;
          lng = position.coords.longitude;
        }
      }

      const { error } = await supabase
        .from('patrol_checkpoints')
        .insert({
          shift_id: activeShift.id,
          guard_id: guardId,
          name: newCheckpointName.trim(),
          lat,
          lng,
          notes: checkpointNotes.trim() || null,
        });

      if (error) throw error;

      toast.success("Checkpoint added successfully");
      setNewCheckpointName("");
      setCheckpointNotes("");
      setDialogOpen(false);
      
      if (refetch) {
        refetch();
      }
    } catch (error) {
      console.error("Error adding checkpoint:", error);
      toast.error("Failed to add checkpoint");
    } finally {
      setAddingCheckpoint(false);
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
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Patrol</h1>
            <p className="text-muted-foreground mt-1">
              Track your patrol route and checkpoints
            </p>
          </div>
          {activeShift && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Checkpoint
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Checkpoint</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="checkpoint-name">Checkpoint Name</Label>
                    <Input
                      id="checkpoint-name"
                      placeholder="e.g., East Gate, Loading Dock"
                      value={newCheckpointName}
                      onChange={(e) => setNewCheckpointName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="checkpoint-notes">Notes (Optional)</Label>
                    <Textarea
                      id="checkpoint-notes"
                      placeholder="Any additional notes..."
                      value={checkpointNotes}
                      onChange={(e) => setCheckpointNotes(e.target.value)}
                    />
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={addNewCheckpoint}
                    disabled={addingCheckpoint}
                  >
                    {addingCheckpoint ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4 mr-2" />
                    )}
                    Add Checkpoint
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {!activeShift ? (
          <div className="glass-card p-12 text-center">
            <Target className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h2 className="text-xl font-semibold text-foreground mb-2">No Active Shift</h2>
            <p className="text-muted-foreground mb-4">
              Start a shift to begin your patrol and track checkpoints
            </p>
            <Button onClick={() => navigate('/guard')}>
              Go to Dashboard
            </Button>
          </div>
        ) : (
          <>
            {/* Progress Card */}
            <div className="glass-card-elevated p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Target className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Patrol Progress</h2>
                    <p className="text-sm text-muted-foreground">
                      {completedCount} of {checkpoints.length} checkpoints completed
                    </p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-primary">
                  {Math.round(progressPercentage)}%
                </span>
              </div>
              <Progress value={progressPercentage} className="h-3" />
            </div>

            {/* Map + Checkpoints */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* GPS Tracking */}
              <div className="lg:col-span-2">
                <GPSTrackingWidget bookingId={activeBooking?.id} />
              </div>

              {/* Checkpoints List */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Checkpoints</h3>
                
                {checkpoints.length === 0 ? (
                  <div className="glass-card p-6 text-center">
                    <MapPin className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground text-sm">No checkpoints yet</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-3"
                      onClick={() => setDialogOpen(true)}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add First Checkpoint
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {checkpoints.map((checkpoint, index) => (
                      <motion.div
                        key={checkpoint.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={cn(
                          "glass-card p-4 cursor-pointer transition-all",
                          checkpoint.completed_at 
                            ? "border-success/30 bg-success/5" 
                            : "hover:border-primary/30"
                        )}
                        onClick={() => !checkpoint.completed_at && handleCompleteCheckpoint(checkpoint.id)}
                      >
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
                            checkpoint.completed_at 
                              ? "bg-success/10" 
                              : "bg-muted"
                          )}>
                            {checkpoint.completed_at ? (
                              <CheckCircle className="w-5 h-5 text-success" />
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-foreground truncate">
                              {checkpoint.name}
                            </p>
                            {checkpoint.completed_at ? (
                              <p className="text-xs text-success mt-1">
                                Completed at {new Date(checkpoint.completed_at).toLocaleTimeString()}
                              </p>
                            ) : (
                              <p className="text-xs text-muted-foreground mt-1">
                                Tap to mark as complete
                              </p>
                            )}
                            {checkpoint.notes && (
                              <p className="text-xs text-muted-foreground mt-2 bg-muted/50 p-2 rounded">
                                {checkpoint.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Location Info */}
            {activeBooking && (
              <div className="glass-card p-4">
                <div className="flex items-center gap-3">
                  <Navigation className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Current Assignment
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {activeBooking.location_address}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </DashboardLayout>
  );
};

export default GuardPatrol;