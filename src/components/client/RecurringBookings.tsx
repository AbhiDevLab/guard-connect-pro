import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Repeat, Plus, Trash2, Pause, Play, Calendar, 
  MapPin, Clock, Shield, Loader2, Edit2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useRecurringBookings, CreateRecurringBookingData, RecurrenceFrequency } from "@/hooks/useRecurringBookings";
import { format } from "date-fns";

const serviceTypes = [
  { value: 'event', label: 'Event Security' },
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'personal', label: 'Personal Protection' }
];

const frequencyOptions: { value: RecurrenceFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 Weeks' },
  { value: 'monthly', label: 'Monthly' }
];

export function RecurringBookingsList() {
  const { 
    recurringBookings, 
    loading, 
    createRecurringBooking, 
    toggleActive, 
    deleteRecurringBooking 
  } = useRecurringBookings();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<CreateRecurringBookingData>({
    service_type: 'residential',
    location_address: '',
    start_time: '09:00',
    duration_hours: 4,
    num_guards: 1,
    frequency: 'weekly',
    start_date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.location_address) return;

    setSaving(true);
    const { error } = await createRecurringBooking(formData);
    setSaving(false);

    if (!error) {
      setDialogOpen(false);
      setFormData({
        service_type: 'residential',
        location_address: '',
        start_time: '09:00',
        duration_hours: 4,
        num_guards: 1,
        frequency: 'weekly',
        start_date: new Date().toISOString().split('T')[0],
        notes: ''
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Repeat className="w-5 h-5 text-primary" />
              Recurring Bookings
            </CardTitle>
            <CardDescription>
              Schedule automatic recurring guard services
            </CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add Recurring
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Recurring Booking</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Service Type</Label>
                    <Select 
                      value={formData.service_type}
                      onValueChange={(v) => setFormData({ ...formData, service_type: v as any })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {serviceTypes.map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Frequency</Label>
                    <Select 
                      value={formData.frequency}
                      onValueChange={(v) => setFormData({ ...formData, frequency: v as RecurrenceFrequency })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {frequencyOptions.map(freq => (
                          <SelectItem key={freq.value} value={freq.value}>
                            {freq.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Location Address *</Label>
                  <Input
                    value={formData.location_address}
                    onChange={(e) => setFormData({ ...formData, location_address: e.target.value })}
                    placeholder="Enter the service location"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End Date (Optional)</Label>
                    <Input
                      type="date"
                      value={formData.end_date || ''}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value || undefined })}
                      min={formData.start_date}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <Input
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Duration (hrs)</Label>
                    <Input
                      type="number"
                      min="1"
                      max="24"
                      value={formData.duration_hours}
                      onChange={(e) => setFormData({ ...formData, duration_hours: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Guards</Label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      value={formData.num_guards}
                      onChange={(e) => setFormData({ ...formData, num_guards: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Notes (Optional)</Label>
                  <Textarea
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value || undefined })}
                    placeholder="Special instructions..."
                    rows={2}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Create Recurring Booking'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {recurringBookings.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Repeat className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No recurring bookings</p>
            <p className="text-sm">Schedule regular guard services</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {recurringBookings.map((rb, index) => (
                <motion.div
                  key={rb.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className={`p-4 rounded-xl transition-colors ${
                    rb.is_active 
                      ? 'bg-success/5 border border-success/20' 
                      : 'bg-secondary/50 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        rb.is_active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                      }`}>
                        <Shield className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-medium capitalize">{rb.service_type} Security</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {rb.frequency} • {rb.num_guards} guard{rb.num_guards > 1 ? 's' : ''} • {rb.duration_hours}h
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleActive(rb.id, !rb.is_active)}
                      >
                        {rb.is_active ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteRecurringBooking(rb.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="w-4 h-4" />
                      <span className="truncate">{rb.location_address}</span>
                    </div>
                    <div className="flex items-center gap-4 text-muted-foreground">
                      <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {rb.start_time}
                      </span>
                      {rb.next_booking_date && rb.is_active && (
                        <span className="flex items-center gap-2 text-primary">
                          <Calendar className="w-4 h-4" />
                          Next: {format(new Date(rb.next_booking_date), 'MMM d, yyyy')}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
