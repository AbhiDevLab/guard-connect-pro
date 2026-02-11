import { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { MapPin, RefreshCw, Loader2, Navigation, User, Clock, Phone, AlertCircle, Radio, Heart } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useBookings";
import { useMapboxToken } from "@/hooks/useMapbox";
import { useRealtimeLocations } from "@/hooks/useRealtimeLocations";
import { useFavoriteGuards } from "@/hooks/useFavoriteGuards";
import { cn } from "@/lib/utils";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

interface TrackableGuard {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  rating: number | null;
  source: 'booking' | 'favorite';
  bookingInfo?: {
    id: string;
    location_address: string;
    start_time: string;
    duration_hours: number;
    status: string;
  };
}

const LiveTracking = () => {
  const { activeBookings, loading } = useBookings();
  const { token: mapboxToken, loading: tokenLoading, error: tokenError } = useMapboxToken();
  const { favorites, loading: favsLoading } = useFavoriteGuards();
  const [selectedGuardId, setSelectedGuardId] = useState<string | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<Map<string, mapboxgl.Marker>>(new Map());

  // Build list of all trackable guards (from bookings + favorites)
  const trackableGuards = useMemo(() => {
    const guardsMap = new Map<string, TrackableGuard>();

    // Add guards from active bookings
    activeBookings.forEach(b => {
      if (b.guard) {
        guardsMap.set(b.guard.id, {
          id: b.guard.id,
          full_name: b.guard.full_name,
          phone: b.guard.phone,
          avatar_url: b.guard.avatar_url,
          rating: b.guard.rating,
          source: 'booking',
          bookingInfo: {
            id: b.id,
            location_address: b.location_address,
            start_time: b.start_time,
            duration_hours: b.duration_hours,
            status: b.status,
          },
        });
      }
    });

    // Add favorite guards (if not already from a booking)
    favorites.forEach(f => {
      if (f.guard && !guardsMap.has(f.guard.id)) {
        guardsMap.set(f.guard.id, {
          id: f.guard.id,
          full_name: f.guard.full_name,
          phone: null,
          avatar_url: f.guard.avatar_url,
          rating: f.guard.rating,
          source: 'favorite',
        });
      }
    });

    return Array.from(guardsMap.values());
  }, [activeBookings, favorites]);

  // Collect all guard IDs for realtime tracking
  const guardIds = useMemo(() => trackableGuards.map(g => g.id), [trackableGuards]);

  // Real-time guard locations
  const { locations: realtimeLocations, loading: locationsLoading } = useRealtimeLocations(guardIds);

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
      new mapboxgl.NavigationControl({ visualizePitch: true }),
      'bottom-right'
    );

    map.current.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserHeading: true,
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

    realtimeLocations.forEach((location) => {
      const existingMarker = markers.current.get(location.guard_id);
      
      if (existingMarker) {
        existingMarker.setLngLat([location.lng, location.lat]);
      } else {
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

        el.addEventListener('click', () => {
          setSelectedGuardId(location.guard_id);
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
  }, [realtimeLocations]);

  const handleRefresh = () => {
    window.location.reload();
  };

  const isDataLoading = loading || favsLoading;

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
              {tokenLoading || isDataLoading ? (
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
              ) : trackableGuards.length === 0 ? (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary/50">
                  <div className="text-center">
                    <div className="w-20 h-20 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                      <MapPin className="w-10 h-10 text-muted-foreground" />
                    </div>
                    <p className="text-lg font-semibold text-foreground">No Guards to Track</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Add guards to your favorites or book a guard to track them here
                    </p>
                  </div>
                </div>
              ) : null}
              <div ref={mapContainer} className="absolute inset-0 rounded-lg" />
            </div>
          </div>

          {/* Guards List */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Tracked Guards</h2>
            
            {isDataLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : trackableGuards.length > 0 ? (
              <div className="space-y-3">
                {trackableGuards.map(guard => {
                  const realtimeLocation = realtimeLocations.find(
                    loc => loc.guard_id === guard.id
                  );
                  const isLive = !!realtimeLocation;

                  return (
                    <motion.div
                      key={guard.id}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => setSelectedGuardId(guard.id)}
                      className={cn(
                        "glass-card p-4 cursor-pointer transition-all",
                        selectedGuardId === guard.id && "ring-2 ring-primary"
                      )}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center text-success font-semibold">
                          {guard.full_name.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground">{guard.full_name}</h4>
                            {guard.source === 'favorite' && (
                              <Heart className="w-3 h-3 text-red-500 fill-red-500" />
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {guard.rating ? `★ ${guard.rating} rating` : 'No rating yet'}
                          </p>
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
                        {guard.bookingInfo && (
                          <>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <MapPin className="w-3 h-3" />
                              <span className="truncate">{guard.bookingInfo.location_address}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              <span>{guard.bookingInfo.start_time} ({guard.bookingInfo.duration_hours}h)</span>
                            </div>
                          </>
                        )}
                        {!guard.bookingInfo && (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Heart className="w-3 h-3" />
                            <span>Favorite guard</span>
                          </div>
                        )}
                      </div>

                      {guard.phone && (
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
                  No guards to track. Add guards to your favorites or create a booking.
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default LiveTracking;
