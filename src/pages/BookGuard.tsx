import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Calendar, MapPin, Clock, Shield, Users, CheckCircle, ArrowRight, ArrowLeft, Loader2, Star } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useNavigate, useLocation } from "react-router-dom";
import { useBookings, CreateBookingData } from "@/hooks/useBookings";

const serviceTypes = [
  { id: "event" as const, icon: Calendar, label: "Event Security", description: "Conferences, parties, concerts" },
  { id: "residential" as const, icon: Shield, label: "Residential", description: "Home & apartment protection" },
  { id: "commercial" as const, icon: MapPin, label: "Commercial", description: "Office & retail security" },
  { id: "personal" as const, icon: Users, label: "Personal", description: "VIP & executive protection" },
];

interface LocationState {
  preferredGuardId?: string;
  preferredGuardName?: string;
}

const BookGuard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { createBooking } = useBookings();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedService, setSelectedService] = useState<CreateBookingData['service_type'] | "">("");
  
  // Get preferred guard from navigation state
  const locationState = location.state as LocationState | null;
  const preferredGuard = locationState?.preferredGuardId ? {
    id: locationState.preferredGuardId,
    name: locationState.preferredGuardName || 'Selected Guard'
  } : null;

  const [formData, setFormData] = useState({
    location: "",
    date: "",
    startTime: "",
    duration: "4",
    guards: "1",
    notes: preferredGuard ? `Preferred guard: ${preferredGuard.name}` : "",
  });

  const handleSubmit = async () => {
    if (!selectedService) return;
    
    setLoading(true);
    const { error } = await createBooking({
      service_type: selectedService,
      location_address: formData.location,
      scheduled_date: formData.date,
      start_time: formData.startTime,
      duration_hours: parseInt(formData.duration),
      num_guards: parseInt(formData.guards),
      notes: formData.notes || undefined,
      guard_id: preferredGuard?.id // Pass the guard_id if a preferred guard was selected
    });
    
    setLoading(false);
    
    if (!error) {
      navigate("/client");
    }
  };

  const totalAmount = parseInt(formData.duration) * parseInt(formData.guards) * 25;

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto"
      >
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Book a Guard</h1>
          <p className="text-muted-foreground mt-1">Complete the steps below to book your security service</p>
          {preferredGuard ? (
            <div className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 text-primary w-fit">
              <Star className="w-4 h-4" />
              <span className="text-sm font-medium">Requesting: {preferredGuard.name}</span>
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg bg-success/10 text-success w-fit">
              <Users className="w-4 h-4" />
              <span className="text-sm font-medium">All guards will be notified • First to accept gets the job</span>
            </div>
          )}
        </div>

        {/* Progress */}
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center flex-1">
              <div className={cn(
                "w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-semibold text-sm sm:text-base transition-all shrink-0",
                step >= s ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
              )}>
                {step > s ? <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" /> : s}
              </div>
              {s < 3 && (
                <div className={cn(
                  "flex-1 h-1 mx-1 sm:mx-2 rounded-full transition-all",
                  step > s ? "bg-primary" : "bg-secondary"
                )} />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Service Type */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h2 className="text-xl font-semibold text-foreground">Select Service Type</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {serviceTypes.map((service) => (
                <button
                  key={service.id}
                  onClick={() => setSelectedService(service.id)}
                  className={cn(
                    "glass-card p-6 text-left transition-all hover:scale-[1.02]",
                    selectedService === service.id && "ring-2 ring-primary bg-primary/10"
                  )}
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-4">
                    <service.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">{service.label}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{service.description}</p>
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <Button
                variant="hero"
                size="lg"
                onClick={() => setStep(2)}
                disabled={!selectedService}
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h2 className="text-xl font-semibold text-foreground">Booking Details</h2>
            <div className="glass-card p-4 sm:p-6 space-y-4">
              <div>
                <Label htmlFor="location">Location Address *</Label>
                <div className="relative mt-1">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="location"
                    placeholder="Enter your full address"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date">Date *</Label>
                  <div className="relative mt-1">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="pl-10"
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="time">Start Time *</Label>
                  <div className="relative mt-1">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="time"
                      type="time"
                      value={formData.startTime}
                      onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="duration">Duration (hours) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    min="1"
                    max="24"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="mt-1"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="guards">Number of Guards *</Label>
                  <Input
                    id="guards"
                    type="number"
                    min="1"
                    max="10"
                    value={formData.guards}
                    onChange={(e) => setFormData({ ...formData, guards: e.target.value })}
                    className="mt-1"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="notes">Special Instructions (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Any special requirements or instructions for the guard..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="mt-1"
                  rows={3}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-3">
              <Button variant="outline" size="lg" onClick={() => setStep(1)} className="order-2 sm:order-1">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button
                variant="hero"
                size="lg"
                onClick={() => setStep(3)}
                disabled={!formData.location || !formData.date || !formData.startTime}
                className="order-1 sm:order-2"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Confirm */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <h2 className="text-lg sm:text-xl font-semibold text-foreground">Confirm Booking</h2>
            <div className="glass-card-elevated p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-4 pb-4 border-b border-border">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground capitalize">
                    {selectedService} Security
                  </h3>
                  <p className="text-muted-foreground">{formData.guards} guard(s) for {formData.duration} hours</p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span className="text-foreground">{formData.location}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-foreground">{new Date(formData.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-foreground">{formData.startTime} ({formData.duration} hours)</span>
                </div>
              </div>

              {formData.notes && (
                <div className="pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground mb-1">Special Instructions:</p>
                  <p className="text-sm text-foreground">{formData.notes}</p>
                </div>
              )}

              <div className="pt-4 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-muted-foreground">Rate per guard/hour</span>
                  <span className="text-foreground">$25.00</span>
                </div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-muted-foreground">Guards × Hours</span>
                  <span className="text-foreground">{formData.guards} × {formData.duration}</span>
                </div>
                <div className="flex items-center justify-between text-lg font-semibold pt-2 border-t border-border">
                  <span className="text-foreground">Total</span>
                  <span className="gradient-text">${totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-3">
              <Button variant="outline" size="lg" onClick={() => setStep(2)} className="order-2 sm:order-1">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button 
                variant="accent" 
                size="lg" 
                onClick={handleSubmit}
                disabled={loading}
                className="order-1 sm:order-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    Confirm Booking
                    <CheckCircle className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </DashboardLayout>
  );
};

export default BookGuard;