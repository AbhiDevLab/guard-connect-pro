import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  MapPin, 
  RefreshCw, 
  AlertTriangle, 
  Shield, 
  Clock,
  Navigation,
  Radio
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeLocations } from "@/hooks/useRealtimeLocations";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { format } from "date-fns";

export default function AdminMonitor() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<{ [key: string]: mapboxgl.Marker }>({});
  const [selectedGuard, setSelectedGuard] = useState<string | null>(null);

  // Fetch active bookings for monitoring
  const { data: activeBookings = [], refetch: refetchBookings } = useQuery({
    queryKey: ["admin-active-bookings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select(`
          id,
          client_id,
          guard_id,
          location_address,
          location_lat,
          location_lng,
          scheduled_date,
          start_time,
          duration_hours,
          status,
          service_type,
          guards(id, full_name, avatar_url, phone)
        `)
        .in("status", ["in_progress", "confirmed"])
        .order("scheduled_date", { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  // Get booking IDs for real-time tracking
  const bookingIds = activeBookings.map(b => b.id);
  const { locations, refetch: refetchLocations } = useRealtimeLocations(bookingIds);

  // Fetch SOS alerts
  const { data: sosAlerts = [] } = useQuery({
    queryKey: ["admin-sos-alerts"],
    queryFn: async () => {
      const { data } = await supabase
        .from("sos_alerts")
        .select(`
          *,
          guards(full_name)
        `)
        .eq("status", "active")
        .order("created_at", { ascending: false });
      return data || [];
    },
    refetchInterval: 10000
  });

  // Fetch Mapbox token
  const { data: mapboxToken } = useQuery({
    queryKey: ["mapbox-token"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-mapbox-token");
      if (error) throw error;
      return data?.token;
    }
  });

  // Initialize map
  useEffect(() => {
    if (!mapboxToken || !mapContainer.current || map.current) return;

    mapboxgl.accessToken = mapboxToken;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [-74.006, 40.7128], // NYC default
      zoom: 11
    });

    map.current.addControl(new mapboxgl.NavigationControl(), "top-right");

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, [mapboxToken]);

  // Update markers for real-time locations
  useEffect(() => {
    if (!map.current) return;

    // Clear old markers
    Object.values(markersRef.current).forEach(marker => marker.remove());
    markersRef.current = {};

    const bounds = new mapboxgl.LngLatBounds();
    let hasValidBounds = false;

    // Add markers for guards with real-time locations
    locations.forEach(location => {
      const guard = location.guard;
      const el = document.createElement("div");
      el.className = "relative cursor-pointer";
      el.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-success border-2 border-white shadow-lg flex items-center justify-center animate-pulse">
          <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
          </svg>
        </div>
      `;

      const popupEl = document.createElement('div');
      popupEl.className = 'p-2';
      const nameP = document.createElement('p');
      nameP.className = 'font-semibold';
      nameP.textContent = guard?.full_name || "Guard";
      const timeP = document.createElement('p');
      timeP.className = 'text-xs text-gray-500';
      timeP.textContent = `Last updated: ${format(new Date(location.recorded_at), "h:mm a")}`;
      const statusP = document.createElement('p');
      statusP.className = 'text-xs text-green-600 font-medium';
      statusP.textContent = '● Live';
      popupEl.append(nameP, timeP, statusP);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([Number(location.lng), Number(location.lat)])
        .setPopup(new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupEl))
        .addTo(map.current!);

      el.addEventListener("click", () => setSelectedGuard(location.guard_id));
      markersRef.current[location.guard_id] = marker;
      bounds.extend([Number(location.lng), Number(location.lat)]);
      hasValidBounds = true;
    });

    // Add markers for SOS alerts
    sosAlerts.forEach(alert => {
      if (!alert.lat || !alert.lng) return;

      const el = document.createElement("div");
      el.className = "relative cursor-pointer animate-bounce";
      el.innerHTML = `
        <div class="w-12 h-12 rounded-full bg-destructive border-2 border-white shadow-lg flex items-center justify-center">
          <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2L1 21h22L12 2zm0 3.99L19.53 19H4.47L12 5.99zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z"/>
          </svg>
        </div>
      `;

      const popupEl = document.createElement('div');
      popupEl.className = 'p-2';
      const titleP = document.createElement('p');
      titleP.className = 'font-semibold text-red-600';
      titleP.textContent = '⚠️ SOS ALERT';
      const nameP = document.createElement('p');
      nameP.className = 'text-sm';
      nameP.textContent = alert.guards?.full_name || "Guard";
      const msgP = document.createElement('p');
      msgP.className = 'text-xs text-gray-500';
      msgP.textContent = alert.message || "Emergency assistance requested";
      const timeP = document.createElement('p');
      timeP.className = 'text-xs';
      timeP.textContent = format(new Date(alert.created_at), "MMM d, h:mm a");
      popupEl.append(titleP, nameP, msgP, timeP);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([Number(alert.lng), Number(alert.lat)])
        .setPopup(new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupEl))
        .addTo(map.current!);

      bounds.extend([Number(alert.lng), Number(alert.lat)]);
      hasValidBounds = true;
    });

    // Add markers for bookings without real-time data
    activeBookings.forEach(booking => {
      if (!booking.location_lat || !booking.location_lng) return;
      if (markersRef.current[booking.guard_id || ""]) return; // Skip if already has real-time marker

      const el = document.createElement("div");
      el.className = "cursor-pointer";
      el.innerHTML = `
        <div class="w-8 h-8 rounded-full bg-muted border-2 border-border shadow-lg flex items-center justify-center">
          <svg class="w-4 h-4 text-muted-foreground" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          </svg>
        </div>
      `;

      const popupEl = document.createElement('div');
      popupEl.className = 'p-2';
      const nameP = document.createElement('p');
      nameP.className = 'font-semibold';
      nameP.textContent = booking.guards?.full_name || "Unassigned";
      const addrP = document.createElement('p');
      addrP.className = 'text-xs text-gray-500';
      addrP.textContent = booking.location_address;
      const statusP = document.createElement('p');
      statusP.className = 'text-xs text-yellow-600';
      statusP.textContent = 'GPS Inactive';
      popupEl.append(nameP, addrP, statusP);

      new mapboxgl.Marker({ element: el })
        .setLngLat([Number(booking.location_lng), Number(booking.location_lat)])
        .setPopup(new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupEl))
        .addTo(map.current!);

      bounds.extend([Number(booking.location_lng), Number(booking.location_lat)]);
      hasValidBounds = true;
    });

    // Fit map to bounds
    if (hasValidBounds && !bounds.isEmpty()) {
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 14 });
    }
  }, [locations, sosAlerts, activeBookings]);

  const handleRefresh = useCallback(() => {
    refetchBookings();
    refetchLocations();
  }, [refetchBookings, refetchLocations]);

  const stats = {
    activeGuards: locations.length,
    totalBookings: activeBookings.length,
    sosAlerts: sosAlerts.length,
    inactiveGps: activeBookings.filter(b => !locations.find(l => l.guard_id === b.guard_id)).length
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-start"
        >
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Live Monitor</h1>
            <p className="text-muted-foreground">Real-time guard tracking and monitoring</p>
          </div>
          <Button onClick={handleRefresh} variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="glass-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                  <Radio className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.activeGuards}</p>
                  <p className="text-xs text-muted-foreground">Live Guards</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.totalBookings}</p>
                  <p className="text-xs text-muted-foreground">Active Jobs</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className={`glass-card ${stats.sosAlerts > 0 ? "border-destructive" : ""}`}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  stats.sosAlerts > 0 ? "bg-destructive/20 animate-pulse" : "bg-muted"
                }`}>
                  <AlertTriangle className={`w-5 h-5 ${stats.sosAlerts > 0 ? "text-destructive" : "text-muted-foreground"}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.sosAlerts}</p>
                  <p className="text-xs text-muted-foreground">SOS Alerts</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center">
                  <Navigation className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.inactiveGps}</p>
                  <p className="text-xs text-muted-foreground">GPS Inactive</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* SOS Alerts Banner */}
        {sosAlerts.length > 0 && (
          <Card className="glass-card border-destructive bg-destructive/10">
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-destructive animate-pulse" />
                <div className="flex-1">
                  <p className="font-semibold text-destructive">Active SOS Alerts</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {sosAlerts.map(alert => (
                      <Badge key={alert.id} variant="destructive" className="gap-1">
                        {alert.guards?.full_name || "Guard"} - {format(new Date(alert.created_at), "h:mm a")}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map */}
          <Card className="glass-card lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                Live Map
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                ref={mapContainer} 
                className="w-full h-[500px] rounded-lg overflow-hidden"
              />
              <div className="flex gap-4 mt-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-success animate-pulse" />
                  <span className="text-muted-foreground">Live</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-muted" />
                  <span className="text-muted-foreground">GPS Inactive</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-destructive animate-bounce" />
                  <span className="text-muted-foreground">SOS Alert</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Guards List */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Active Guards
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 max-h-[500px] overflow-y-auto">
              {activeBookings.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No active assignments</p>
              ) : (
                activeBookings.map(booking => {
                  const isLive = locations.some(l => l.guard_id === booking.guard_id);
                  const hasSOS = sosAlerts.some(a => a.guard_id === booking.guard_id);
                  
                  return (
                    <div 
                      key={booking.id}
                      className={`p-3 rounded-lg bg-secondary/50 border ${
                        hasSOS ? "border-destructive" : 
                        isLive ? "border-success/50" : "border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={booking.guards?.avatar_url || undefined} />
                          <AvatarFallback>
                            {booking.guards?.full_name?.charAt(0) || "G"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium truncate">{booking.guards?.full_name || "Unassigned"}</p>
                            {hasSOS && (
                              <Badge variant="destructive" className="text-xs">SOS</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {booking.location_address}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant={isLive ? "default" : "secondary"} className="text-xs">
                            {isLive ? "● Live" : "GPS Off"}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {booking.service_type}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
