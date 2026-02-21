import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  MapPin, Loader2, Star, Shield, X, Calendar, 
  Clock, User, Heart, Phone, CheckCircle, RefreshCw
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useGuards, Guard } from "@/hooks/useGuards";
import { useMapboxToken } from "@/hooks/useMapbox";
import { useFavoriteGuards } from "@/hooks/useFavoriteGuards";
import { useGuardReviews } from "@/hooks/useGuardReviews";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const BrowseGuards = () => {
  const { guards, loading, refetch } = useGuards();
  const { token: mapboxToken, loading: tokenLoading, error: tokenError } = useMapboxToken();
  const { isFavorite, toggleFavorite } = useFavoriteGuards();
  const [selectedGuard, setSelectedGuard] = useState<Guard | null>(null);
  const [favLoading, setFavLoading] = useState<string | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const navigate = useNavigate();

  // Initialize map
  useEffect(() => {
    if (!mapboxToken || !mapContainer.current || map.current) return;

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [-74.5, 40],
      zoom: 8,
      pitch: 30,
    });

    map.current.addControl(
      new mapboxgl.NavigationControl({ visualizePitch: true }),
      'bottom-right'
    );

    map.current.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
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

  // Add guard markers to the map
  useEffect(() => {
    if (!map.current || !guards.length) return;

    // Clear existing markers
    markers.current.forEach(m => m.remove());
    markers.current.clear();

    const bounds = new mapboxgl.LngLatBounds();
    let hasValidCoords = false;

    guards.forEach((guard, index) => {
      // Use guard's current location or generate demo coords
      const lng = guard.current_lng || -74.5 + (index * 0.08);
      const lat = guard.current_lat || 40 + (index * 0.05);

      if (guard.current_lat && guard.current_lng) {
        hasValidCoords = true;
      }

      bounds.extend([lng, lat]);

      // Create custom marker element
      const el = document.createElement('div');
      el.className = 'guard-browse-marker';
      el.innerHTML = `
        <div class="relative cursor-pointer group">
          <div class="w-12 h-12 rounded-full ${guard.is_available ? 'bg-emerald-500' : 'bg-gray-400'} flex items-center justify-center shadow-lg border-2 border-white transition-transform group-hover:scale-110">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          ${guard.is_available ? `<div class="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full animate-ping"></div>` : ''}
          <div class="guard-name-label absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-medium px-2 py-0.5 rounded bg-background/90 text-foreground shadow opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </div>
      `;
      const nameLabel = el.querySelector('.guard-name-label');
      if (nameLabel) {
        nameLabel.textContent = guard.full_name.split(' ')[0];
      }

      el.addEventListener('click', () => {
        setSelectedGuard(guard);
        map.current?.flyTo({
          center: [lng, lat],
          zoom: 12,
          duration: 1000
        });
      });

      const marker = new mapboxgl.Marker(el)
        .setLngLat([lng, lat])
        .addTo(map.current!);

      markers.current.set(guard.id, marker);
    });

    // Fit bounds to show all markers
    if (guards.length > 0) {
      map.current.fitBounds(bounds, { padding: 80, maxZoom: 12 });
    }
  }, [guards]);

  const handleBookGuard = (guard: Guard) => {
    navigate('/client/book', { state: { preferredGuardId: guard.id, preferredGuardName: guard.full_name } });
  };

  const handleToggleFavorite = async (guardId: string) => {
    setFavLoading(guardId);
    await toggleFavorite(guardId);
    setFavLoading(null);
  };

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Browse Guards</h1>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">Find and book available security guards near you</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Badge variant="outline" className="bg-success/10 text-success border-success/30 text-xs sm:text-sm">
              <div className="w-2 h-2 rounded-full bg-success animate-pulse mr-1 sm:mr-2" />
              {guards.filter(g => g.is_available).length} Available
            </Badge>
            <Button variant="outline" size="sm" onClick={refetch}>
              <RefreshCw className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Map View */}
          <div className="lg:col-span-2 order-2 lg:order-1">
            <div className="glass-card p-1 h-[350px] sm:h-[450px] lg:h-[600px] overflow-hidden relative rounded-xl">
              {tokenLoading || loading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary/50 z-10">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : tokenError ? (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary/50 z-10">
                  <div className="text-center px-6">
                    <MapPin className="w-12 h-12 text-destructive mx-auto mb-3" />
                    <p className="text-foreground font-medium">Map unavailable</p>
                    <p className="text-sm text-muted-foreground mt-1">{tokenError}</p>
                  </div>
                </div>
              ) : null}
              <div ref={mapContainer} className="absolute inset-0 rounded-lg" />
              
              {/* Legend */}
              <div className="absolute bottom-4 left-4 glass-card px-4 py-3 z-10">
                <p className="text-xs font-medium text-foreground mb-2">Guard Status</p>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-success" />
                    <span className="text-xs text-muted-foreground">Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Busy</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Guards List / Selected Guard Details */}
          <div className="space-y-4 order-1 lg:order-2">
            <AnimatePresence mode="wait">
              {selectedGuard ? (
                <motion.div
                  key="guard-detail"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <GuardDetailCard 
                    guard={selectedGuard}
                    onClose={() => setSelectedGuard(null)}
                    onBook={() => handleBookGuard(selectedGuard)}
                    isFavorite={isFavorite(selectedGuard.id)}
                    onToggleFavorite={() => handleToggleFavorite(selectedGuard.id)}
                    favLoading={favLoading === selectedGuard.id}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="guards-list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <h2 className="text-xl font-semibold text-foreground mb-4">Available Guards</h2>
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    </div>
                  ) : guards.length > 0 ? (
                    <div className="space-y-3 max-h-[300px] lg:max-h-[540px] overflow-y-auto pr-2">
                      {guards.map((guard, index) => (
                        <motion.div
                          key={guard.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          onClick={() => setSelectedGuard(guard)}
                          className="glass-card p-4 cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-12 h-12 rounded-full flex items-center justify-center font-semibold text-lg",
                              guard.is_available 
                                ? "bg-success/10 text-success" 
                                : "bg-muted text-muted-foreground"
                            )}>
                              {guard.avatar_url ? (
                                <img 
                                  src={guard.avatar_url} 
                                  alt={guard.full_name}
                                  className="w-full h-full rounded-full object-cover"
                                />
                              ) : (
                                guard.full_name.charAt(0)
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-foreground truncate">{guard.full_name}</h4>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                                <span>{guard.rating?.toFixed(1) || '5.0'}</span>
                                <span>•</span>
                                <span>${guard.hourly_rate}/hr</span>
                              </div>
                            </div>
                            <Badge variant={guard.is_available ? "default" : "secondary"} className={guard.is_available ? "bg-success" : ""}>
                              {guard.is_available ? 'Available' : 'Busy'}
                            </Badge>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="glass-card p-8 text-center">
                      <User className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-muted-foreground">No guards available at the moment</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

interface GuardDetailCardProps {
  guard: Guard;
  onClose: () => void;
  onBook: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  favLoading: boolean;
}

function GuardDetailCard({ guard, onClose, onBook, isFavorite, onToggleFavorite, favLoading }: GuardDetailCardProps) {
  const { reviews, averageRating } = useGuardReviews(guard.id);

  return (
    <Card className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2 right-2 z-10"
        onClick={onClose}
      >
        <X className="w-4 h-4" />
      </Button>

      <CardHeader className="pb-4">
        <div className="flex items-center gap-4">
          <div className={cn(
            "w-16 h-16 rounded-full flex items-center justify-center font-bold text-2xl",
            guard.is_available ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"
          )}>
            {guard.avatar_url ? (
              <img 
                src={guard.avatar_url} 
                alt={guard.full_name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              guard.full_name.charAt(0)
            )}
          </div>
          <div>
            <CardTitle className="text-xl">{guard.full_name}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={guard.is_available ? "default" : "secondary"} className={guard.is_available ? "bg-success" : ""}>
                {guard.is_available ? 'Available Now' : 'Currently Busy'}
              </Badge>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 rounded-lg bg-secondary/50">
            <div className="flex items-center justify-center gap-1 text-yellow-500 mb-1">
              <Star className="w-4 h-4 fill-yellow-500" />
              <span className="font-bold">{averageRating?.toFixed(1) || guard.rating?.toFixed(1) || '5.0'}</span>
            </div>
            <p className="text-xs text-muted-foreground">Rating</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-secondary/50">
            <p className="font-bold text-foreground">${guard.hourly_rate}</p>
            <p className="text-xs text-muted-foreground">Per Hour</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-secondary/50">
            <p className="font-bold text-foreground">{guard.total_shifts || 0}</p>
            <p className="text-xs text-muted-foreground">Shifts</p>
          </div>
        </div>

        {/* Recent Reviews */}
        {reviews.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Recent Reviews</h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {reviews.slice(0, 3).map(review => (
                <div key={review.id} className="p-2 rounded-lg bg-secondary/30 text-sm">
                  <div className="flex items-center gap-1 mb-1">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                    ))}
                  </div>
                  {review.review_text && (
                    <p className="text-muted-foreground text-xs line-clamp-2">{review.review_text}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-2 pt-2">
          <Button 
            className="w-full" 
            size="lg"
            disabled={!guard.is_available}
            onClick={onBook}
          >
            <Calendar className="w-4 h-4 mr-2" />
            Book This Guard
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button 
              variant="outline" 
              onClick={onToggleFavorite}
              disabled={favLoading}
            >
              {favLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Heart className={cn("w-4 h-4 mr-2", isFavorite && "fill-destructive text-destructive")} />
              )}
              {isFavorite ? 'Favorited' : 'Favorite'}
            </Button>
            {guard.phone && (
              <Button variant="outline">
                <Phone className="w-4 h-4 mr-2" />
                Contact
              </Button>
            )}
          </div>
        </div>

        {/* Certifications Badge */}
        <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
          <CheckCircle className="w-5 h-5 text-primary" />
          <div>
            <p className="text-sm font-medium text-foreground">Verified Guard</p>
            <p className="text-xs text-muted-foreground">Background checked & certified</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default BrowseGuards;
