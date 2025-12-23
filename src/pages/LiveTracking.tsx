import { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { MapPin, RefreshCw, Loader2, Navigation, User, Clock, Phone, AlertCircle, Radio } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { useMapboxToken } from "@/hooks/useMapbox";
import { useRealtimeLocations } from "@/hooks/useRealtimeLocations";
import { cn } from "@/lib/utils";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const LiveTracking = () => {
  const { activeBookings, loading } = useBookings();
  const { token: mapboxToken, loading: tokenLoading, error: tokenError } = useMapboxToken();
  const [selectedBooking, setSelectedBooking] = useState<string | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<Map<string, mapboxgl.Marker>>(new Map());

  // Get booking IDs for realtime tracking
  const bookingIds = useMemo(() => 
    activeBookings.filter(b => b.status === 'in_progress').map(b => b.id),
    [activeBookings]
  );

  // Real-time guard locations
  const { locations: realtimeLocations, loading: locationsLoading } = useRealtimeLocations(bookingIds);

  // Get active bookings with assigned guards
  const trackableBookings = activeBookings.filter(b => b.guard && b.status === 'in_progress');

  // Initialize map when token is ready
  useEffect(() => {
    if (!mapboxToken || !mapContainer.current || map.current) return;

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-74.5, 40],
      zoom: 9,
      pitch: 45,
    });

    map.current.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
      }),
      'bottom-right'
    );

    map.current.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true
        },
        trackUserLocation: true,
        showUserHeading: true
      }),
      'bottom-right'
    );

    return () => {
      markers.current.forEach(m => m.remove());
      map.current?.remove();
      map.current = null;
    };
  }, [mapboxToken]);

  // Update markers when realtime locations change
  useEffect(() => {
    if (!map.current) return;

    // Create or update markers for each guard location
    realtimeLocations.forEach((location) => {
      const existingMarker = markers.current.get(location.guard_id);
      
      if (existingMarker) {
        // Update existing marker position with animation
        existingMarker.setLngLat([location.lng, location.lat]);
      } else {
        // Create new marker
        const el = document.createElement('div');
        el.className = 'guard-marker';
        el.innerHTML = `
          <div class="relative">
            <div class="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center shadow-lg cursor-pointer border-2 border-white animate-pulse">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
            <div class="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full animate-ping"></div>
          </div>
        `;

        const booking = trackableBookings.find(b => 
          b.guard && realtimeLocations.some(loc => loc.guard_id === b.guard?.id)
        );

        el.addEventListener('click', () => {
          if (booking) {
            setSelectedBooking(booking.id);
          }
        });

        const marker = new mapboxgl.Marker(el)
          .setLngLat([location.lng, location.lat])
          .setPopup(
            new mapboxgl.Popup({ offset: 25 })
              .setHTML(`
                <div style="padding: 8px; color: #333;">
                  <strong>${location.guard?.full_name || 'Guard'}</strong><br/>
                  <small>Last update: ${new Date(location.recorded_at).toLocaleTimeString()}</small>
                </div>
              `)
          )
          .addTo(map.current!);

        markers.current.set(location.guard_id, marker);
      }
    });

    // Fit bounds if we have locations
    if (realtimeLocations.length > 0 && map.current) {
      const bounds = new mapboxgl.LngLatBounds();
      realtimeLocations.forEach((location) => {
        bounds.extend([location.lng, location.lat]);
      });
      map.current.fitBounds(bounds, { padding: 80, maxZoom: 15 });
    }
  }, [realtimeLocations, trackableBookings]);

  // Fallback markers for bookings without realtime data
  useEffect(() => {
    if (!map.current || !trackableBookings.length) return;

    trackableBookings.forEach((booking, index) => {
      // Skip if we have realtime data for this guard
      if (booking.guard && realtimeLocations.some(loc => loc.guard_id === booking.guard?.id)) {
        return;
      }

      const guardId = booking.guard?.id;
      if (!guardId || markers.current.has(guardId)) return;

      // Use booking location or default coords
      const lng = Number(booking.location_lng) || -74.5 + (index * 0.1);
      const lat = Number(booking.location_lat) || 40 + (index * 0.05);

      const el = document.createElement('div');
      el.className = 'guard-marker-static';
      el.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-yellow-500 flex items-center justify-center shadow-lg cursor-pointer border-2 border-white opacity-70">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
      `;

      el.addEventListener('click', () => {
        setSelectedBooking(booking.id);
      });

      const marker = new mapboxgl.Marker(el)
        .setLngLat([lng, lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <div style="padding: 8px; color: #333;">
                <strong>${booking.guard?.full_name}</strong><br/>
                <small style="color: #f59e0b;">GPS not active</small><br/>
                <small>${booking.location_address}</small>
              </div>
            `)
        )
        .addTo(map.current!);

      markers.current.set(guardId, marker);
    });

    // Fit map to all markers
    if (markers.current.size > 0 && map.current && realtimeLocations.length === 0) {
      const bounds = new mapboxgl.LngLatBounds();
      trackableBookings.forEach((booking, index) => {
        const lng = Number(booking.location_lng) || -74.5 + (index * 0.1);
        const lat = Number(booking.location_lat) || 40 + (index * 0.05);
        bounds.extend([lng, lat]);
      });
      map.current.fitBounds(bounds, { padding: 80 });
    }
  }, [trackableBookings, realtimeLocations]);

  const handleRefresh = () => {
    window.location.reload();
  };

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
          <div className="flex items-center gap-3">
            {realtimeLocations.length > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-success/10 text-success text-sm">
                <Radio className="w-4 h-4 animate-pulse" />
                <span>{realtimeLocations.length} live</span>
              </div>
            )}
            <Button variant="outline" onClick={handleRefresh}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map View */}
          <div className="lg:col-span-2">
            <div className="glass-card p-1 h-[500px] overflow-hidden relative rounded-xl">
              {tokenLoading || loading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary/50">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : tokenError ? (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary/50">
                  <div className="text-center px-6">
                    <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-3" />
                    <p className="text-foreground font-medium">Map unavailable</p>
                    <p className="text-sm text-muted-foreground mt-1">{tokenError}</p>
                  </div>
                </div>
              ) : trackableBookings.length === 0 ? (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary/50">
                  <div className="text-center">
                    <div className="w-20 h-20 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                      <MapPin className="w-10 h-10 text-muted-foreground" />
                    </div>
                    <p className="text-lg font-semibold text-foreground">No Active Guards</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Guards will appear here during active shifts
                    </p>
                  </div>
                </div>
              ) : null}
              <div ref={mapContainer} className="absolute inset-0 rounded-lg" />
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
                {trackableBookings.map(booking => {
                  const realtimeLocation = realtimeLocations.find(
                    loc => loc.guard_id === booking.guard?.id
                  );
                  const isLive = !!realtimeLocation;

                  return (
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
                        <div className="flex flex-col items-end gap-1">
                          <div className={cn(
                            "w-3 h-3 rounded-full",
                            isLive ? "bg-success animate-pulse" : "bg-yellow-500"
                          )} />
                          <span className={cn(
                            "text-xs",
                            isLive ? "text-success" : "text-yellow-500"
                          )}>
                            {isLive ? 'Live' : 'GPS off'}
                          </span>
                        </div>
                      </div>

                      {isLive && realtimeLocation && (
                        <div className="p-2 rounded-lg bg-success/5 border border-success/20 mb-3">
                          <div className="flex items-center gap-2 text-xs text-success">
                            <Radio className="w-3 h-3 animate-pulse" />
                            <span>
                              Updated {new Date(realtimeLocation.recorded_at).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      )}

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
                  );
                })}
              </div>
            ) : (
              <div className="glass-card p-8 text-center">
                <User className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No guards on active duty right now
                </p>
              </div>
            )}

            {/* Upcoming Bookings */}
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
