import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { MapPin, RefreshCw, Loader2, Navigation, User, Clock, Phone } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { cn } from "@/lib/utils";

const LiveTracking = () => {
  const { activeBookings, loading } = useBookings();
  const [selectedBooking, setSelectedBooking] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Get active bookings with assigned guards
  const trackableBookings = activeBookings.filter(b => b.guard && b.status === 'in_progress');

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Live Tracking</h1>
            <p className="text-muted-foreground mt-1">Monitor your guards in real-time</p>
          </div>
          <Button variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map View */}
          <div className="lg:col-span-2">
            <div className="glass-card p-1 h-[500px] overflow-hidden relative">
              {/* Map Placeholder - Mapbox would go here */}
              <div className="absolute inset-0 bg-secondary/50">
                {/* Grid pattern */}
                <div 
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: `
                      linear-gradient(hsl(var(--primary) / 0.3) 1px, transparent 1px),
                      linear-gradient(90deg, hsl(var(--primary) / 0.3) 1px, transparent 1px)
                    `,
                    backgroundSize: '50px 50px'
                  }}
                />

                {/* Map Content */}
                <div className="absolute inset-0 flex items-center justify-center">
                  {loading ? (
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  ) : trackableBookings.length > 0 ? (
                    <div className="text-center">
                      <div className="w-20 h-20 mx-auto rounded-full bg-primary/20 flex items-center justify-center mb-4 animate-pulse-glow">
                        <Navigation className="w-10 h-10 text-primary" />
                      </div>
                      <p className="text-lg font-semibold text-foreground">
                        {trackableBookings.length} Guard{trackableBookings.length > 1 ? 's' : ''} Active
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Add Mapbox token for live GPS tracking
                      </p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="w-20 h-20 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                        <MapPin className="w-10 h-10 text-muted-foreground" />
                      </div>
                      <p className="text-lg font-semibold text-foreground">No Active Guards</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Guards will appear here during active shifts
                      </p>
                    </div>
                  )}
                </div>

                {/* Simulated Guard Markers */}
                {trackableBookings.map((booking, index) => (
                  <motion.div
                    key={booking.id}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className={cn(
                      "absolute w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all",
                      selectedBooking === booking.id
                        ? "bg-primary shadow-lg shadow-primary/50 scale-110 z-10"
                        : "bg-success shadow-lg shadow-success/30"
                    )}
                    style={{
                      top: `${30 + index * 20}%`,
                      left: `${25 + index * 25}%`
                    }}
                    onClick={() => setSelectedBooking(booking.id)}
                  >
                    <User className="w-6 h-6 text-success-foreground" />
                  </motion.div>
                ))}
              </div>

              {/* Map Controls */}
              <div className="absolute bottom-4 right-4 flex flex-col gap-2">
                <Button variant="glass" size="icon">
                  <span className="text-lg font-bold">+</span>
                </Button>
                <Button variant="glass" size="icon">
                  <span className="text-lg font-bold">−</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Guards List */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Active Guards</h2>
            
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : trackableBookings.length > 0 ? (
              <div className="space-y-3">
                {trackableBookings.map(booking => (
                  <motion.div
                    key={booking.id}
                    whileHover={{ scale: 1.02 }}
                    onClick={() => setSelectedBooking(booking.id)}
                    className={cn(
                      "glass-card p-4 cursor-pointer transition-all",
                      selectedBooking === booking.id && "ring-2 ring-primary"
                    )}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center text-success font-semibold">
                        {booking.guard?.full_name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-foreground">{booking.guard?.full_name}</h4>
                        <p className="text-xs text-muted-foreground">★ {booking.guard?.rating} rating</p>
                      </div>
                      <div className="w-3 h-3 rounded-full bg-success animate-pulse" />
                    </div>

                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="w-3 h-3" />
                        <span className="truncate">{booking.location_address}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>{booking.start_time} ({booking.duration_hours}h)</span>
                      </div>
                    </div>

                    {booking.guard?.phone && (
                      <Button variant="outline" size="sm" className="w-full mt-3">
                        <Phone className="w-3 h-3 mr-2" />
                        Contact Guard
                      </Button>
                    )}
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="glass-card p-8 text-center">
                <User className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No guards on active duty right now
                </p>
              </div>
            )}

            {/* All Active Bookings */}
            {activeBookings.filter(b => b.status !== 'in_progress').length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-medium text-muted-foreground mb-3">Upcoming</h3>
                <div className="space-y-2">
                  {activeBookings.filter(b => b.status !== 'in_progress').map(booking => (
                    <div key={booking.id} className="glass-card p-3 opacity-60">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-foreground capitalize">{booking.service_type}</span>
                        <span className="text-xs text-muted-foreground">{booking.scheduled_date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default LiveTracking;