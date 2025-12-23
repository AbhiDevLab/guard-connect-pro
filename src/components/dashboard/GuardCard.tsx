import { motion } from "framer-motion";
import { MapPin, Clock, User, CheckCircle, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Guard {
  id: string;
  name: string;
  status: "online" | "on-patrol" | "break" | "offline";
  location: string;
  shift: string;
  avatar?: string;
}

interface GuardCardProps {
  guard: Guard;
  onClick?: () => void;
}

const statusConfig = {
  online: { label: "Online", color: "success", icon: CheckCircle },
  "on-patrol": { label: "On Patrol", color: "primary", icon: MapPin },
  break: { label: "On Break", color: "accent", icon: Clock },
  offline: { label: "Offline", color: "muted", icon: AlertTriangle },
};

export function GuardCard({ guard, onClick }: GuardCardProps) {
  const status = statusConfig[guard.status];

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      className="glass-card p-4 cursor-pointer hover:border-primary/30 transition-all"
    >
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
          {guard.avatar ? (
            <img src={guard.avatar} alt={guard.name} className="w-full h-full rounded-full object-cover" />
          ) : (
            <User className="w-6 h-6" />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-foreground truncate">{guard.name}</h4>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="w-3 h-3" />
            <span className="truncate">{guard.location}</span>
          </div>
        </div>

        {/* Status */}
        <div className={cn(
          "px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5",
          status.color === "success" && "bg-success/10 text-success",
          status.color === "primary" && "bg-primary/10 text-primary",
          status.color === "accent" && "bg-accent/10 text-accent",
          status.color === "muted" && "bg-muted text-muted-foreground",
        )}>
          <status.icon className="w-3 h-3" />
          {status.label}
        </div>
      </div>

      {/* Shift Info */}
      <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="w-4 h-4" />
        <span>Shift: {guard.shift}</span>
      </div>
    </motion.div>
  );
}