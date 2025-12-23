import { motion } from "framer-motion";
import { MapPin } from "lucide-react";

interface MapViewProps {
  guards?: Array<{
    id: string;
    name: string;
    lat: number;
    lng: number;
    status: string;
  }>;
}

export function MapView({ guards = [] }: MapViewProps) {
  return (
    <div className="glass-card p-4 h-[400px] relative overflow-hidden">
      {/* Map Background */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: `
            linear-gradient(hsl(var(--primary) / 0.1) 1px, transparent 1px),
            linear-gradient(90deg, hsl(var(--primary) / 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Simulated Map */}
      <div className="relative z-10 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-4 animate-pulse-glow">
            <MapPin className="w-10 h-10 text-primary" />
          </div>
          <p className="text-lg font-semibold text-foreground">Live Map View</p>
          <p className="text-sm text-muted-foreground mt-1">
            {guards.length > 0 ? `${guards.length} guards active` : "No active guards"}
          </p>
        </div>
      </div>

      {/* Guard Markers (Simulated) */}
      {guards.map((guard, index) => (
        <motion.div
          key={guard.id}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: index * 0.1 }}
          className="absolute w-8 h-8 rounded-full bg-success flex items-center justify-center shadow-lg shadow-success/30 cursor-pointer hover:scale-110 transition-transform"
          style={{
            top: `${20 + (index * 25) % 60}%`,
            left: `${15 + (index * 30) % 70}%`,
          }}
        >
          <MapPin className="w-4 h-4 text-success-foreground" />
        </motion.div>
      ))}
    </div>
  );
}