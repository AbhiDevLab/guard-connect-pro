import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { MapPin, RefreshCw, Loader2, User, Clock, Phone, AlertCircle, Radio, Heart } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useMapboxToken } from "@/hooks/useMapbox";
import { useRealtimeLocations } from "@/hooks/useRealtimeLocations";
import { useFavoriteGuards } from "@/hooks/useFavoriteGuards";
import { cn } from "@/lib/utils";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const LiveTracking = () => {
  const { token: mapboxToken, loading: tokenLoading, error: tokenError } = useMapboxToken();
  const { isFavorite } = useFavoriteGuards();
  const [selectedGuardId, setSelectedGuardId] = useState<string | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<Map<string, mapboxgl.Marker>>(new Map());

  // Track ALL guards — no filter
  const { locations: realtimeLocations, loading: locationsLoading } = useRealtimeLocations();

  const [mapReady, setMapReady] = useState(false);

  // Initialize map when token is ready
  useEffect(() => {
    if (!mapboxToken || !mapContainer.current || map.current) return;

    mapboxgl.accessToken = mapboxToken;

    const mapInstance = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-74.5, 40],
      zoom: 9,
      pitch: 45,
    });

    mapInstance.addControl(
      new mapboxgl.NavigationControl({ visualizePitch: true }),
      'bottom-right'
    );

    mapInstance.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserHeading: true,
      }),
      'bottom-right'
    );

    mapInstance.on('load', () => {
      setMapReady(true);
    });

    map.current = mapInstance;

    return () => {
      markers.current.forEach(m => m.remove());
      map.current?.remove();
      map.current = null;
      setMapReady(false);
    };
  }, [mapboxToken]);

  // Update markers when realtime locations change and map is ready
  useEffect(() => {
    if (!map.current || !mapReady) return;

    // Remove old markers that are no longer in the list
    const currentGuardIds = new Set(realtimeLocations.map(l => l.guard_id));
    markers.current.forEach((marker, guardId) => {
      if (!currentGuardIds.has(guardId)) {
        marker.remove();
        markers.current.delete(guardId);
      }
    });

    realtimeLocations.forEach((location) => {
      const existingMarker = markers.current.get(location.guard_id);
      const guardName = location.guard?.full_name || 'Guard';
      
      if (existingMarker) {
        existingMarker.setLngLat([location.lng, location.lat]);
        // Update popup content with latest name
        existingMarker.getPopup()?.setHTML(`
          <div style="padding: 8px; color: #333;">
            <strong>${guardName}</strong><br/>
            <small>Last update: ${new Date(location.recorded_at).toLocaleTimeString()}</small>
          </div>
        `);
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
                  <strong>${guardName}</strong><br/>
                  <small>Last update: ${new Date(location.recorded_at).toLocaleTimeString()}</small>
                </div>
              `)
          )
          .addTo(map.current!);

        markers.current.set(location.guard_id, marker);
      }
    });

    // Fit bounds if we have locations
    if (realtimeLocations.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      realtimeLocations.forEach((location) => {
        bounds.extend([location.lng, location.lat]);
      });
      map.current.fitBounds(bounds, { padding: 80, maxZoom: 15 });
    }
  }, [realtimeLocations, mapReady]);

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
            <p className="text-muted-foreground mt-1">Monitor all guards sharing their location in real-time</p>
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
            <div className="border border-border/50 rounded-xl h-[500px] overflow-hidden relative bg-black">
              {tokenLoading || locationsLoading ? (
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
              ) : realtimeLocations.length === 0 ? (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary/50 z-10">
                  <div className="text-center">
                    <div className="w-20 h-20 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                      <MapPin className="w-10 h-10 text-muted-foreground" />
                    </div>
                    <p className="text-lg font-semibold text-foreground">No Guards Online</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Guards will appear here when they share their location
                    </p>
                  </div>
                </div>
              ) : null}
              <div ref={mapContainer} className="absolute inset-0 rounded-lg z-0" style={{ minHeight: '100%' }} />
            </div>
          </div>

          {/* Guards List */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">
              Active Guards ({realtimeLocations.length})
            </h2>
            
            {locationsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : realtimeLocations.length > 0 ? (
              <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                {realtimeLocations.map(location => {
                  const guardName = location.guard?.full_name || 'Guard';
                  const isFav = location.guard ? isFavorite(location.guard.id) : false;

                  return (
                    <motion.div
                      key={location.guard_id}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => {
                        setSelectedGuardId(location.guard_id);
                        if (map.current) {
                          map.current.flyTo({
                            center: [location.lng, location.lat],
                            zoom: 15,
                            duration: 1200,
                          });
                          // Open the marker popup after flying
                          const marker = markers.current.get(location.guard_id);
                          if (marker) {
                            setTimeout(() => marker.togglePopup(), 1200);
                          }
                        }
                      }}
                      className={cn(
                        "glass-card p-4 cursor-pointer transition-all",
                        selectedGuardId === location.guard_id && "ring-2 ring-primary"
                      )}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center text-success font-semibold">
                          {guardName.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-foreground truncate">{guardName}</h4>
                            {isFav && <Heart className="w-3 h-3 text-destructive fill-destructive shrink-0" />}
                          </div>
                        </div>
                        <div className="w-3 h-3 rounded-full bg-success animate-pulse shrink-0" />
                      </div>

                      <div className="p-2 rounded-lg bg-success/5 border border-success/20">
                        <div className="flex items-center gap-2 text-xs text-success">
                          <Radio className="w-3 h-3 animate-pulse" />
                          <span>
                            Updated {new Date(location.recorded_at).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>

                      {location.guard?.phone && (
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
                  No guards are currently sharing their location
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
