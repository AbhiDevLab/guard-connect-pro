import { motion } from "framer-motion";
import { MapPin, Navigation, Loader2, WifiOff, Signal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGPSTracking } from "@/hooks/useGPSTracking";
import { cn } from "@/lib/utils";

interface GPSTrackingWidgetProps {
  bookingId?: string;
}

export function GPSTrackingWidget({ bookingId }: GPSTrackingWidgetProps) {
  const { 
    location, 
    isTracking, 
    error, 
    startTracking, 
    stopTracking 
  } = useGPSTracking({ bookingId });

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center",
            isTracking ? "bg-success/20" : "bg-muted"
          )}>
            {isTracking ? (
              <Navigation className="w-5 h-5 text-success animate-pulse" />
            ) : (
              <MapPin className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-foreground">GPS Tracking</h3>
            <p className="text-xs text-muted-foreground">
              {isTracking ? 'Location sharing active' : 'Location sharing off'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isTracking && (
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-3 h-3 rounded-full bg-success"
            />
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive mb-4">
          <WifiOff className="w-4 h-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {location && isTracking && (
        <div className="p-3 rounded-lg bg-secondary/50 mb-4 space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Signal className="w-4 h-4 text-success" />
            <span className="text-muted-foreground">Accuracy:</span>
            <span className="text-foreground">{Math.round(location.accuracy)}m</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="text-muted-foreground">Coordinates:</span>
            <span className="text-foreground font-mono text-xs">
              {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
            </span>
          </div>
          <div className="text-xs text-muted-foreground">
            Last update: {location.timestamp.toLocaleTimeString()}
          </div>
        </div>
      )}

      <Button
        onClick={isTracking ? stopTracking : startTracking}
        variant={isTracking ? "destructive" : "default"}
        className="w-full"
      >
        {isTracking ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Stop Sharing Location
          </>
        ) : (
          <>
            <Navigation className="w-4 h-4 mr-2" />
            Start Sharing Location
          </>
        )}
      </Button>
    </div>
  );
}
