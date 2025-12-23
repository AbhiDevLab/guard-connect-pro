import { motion } from "framer-motion";
import { AlertTriangle, Info, CheckCircle, XCircle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Alert {
  id: string;
  type: "info" | "warning" | "success" | "error";
  title: string;
  message: string;
  time: string;
  read?: boolean;
}

interface AlertCardProps {
  alert: Alert;
  onClick?: () => void;
}

const typeConfig = {
  info: { icon: Info, color: "primary" },
  warning: { icon: AlertTriangle, color: "accent" },
  success: { icon: CheckCircle, color: "success" },
  error: { icon: XCircle, color: "destructive" },
};

export function AlertCard({ alert, onClick }: AlertCardProps) {
  const config = typeConfig[alert.type];

  return (
    <motion.div
      whileHover={{ x: 5 }}
      onClick={onClick}
      className={cn(
        "glass-card p-4 cursor-pointer transition-all border-l-4",
        !alert.read && "bg-card/80",
        config.color === "primary" && "border-l-primary",
        config.color === "accent" && "border-l-accent",
        config.color === "success" && "border-l-success",
        config.color === "destructive" && "border-l-destructive",
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
          config.color === "primary" && "bg-primary/10 text-primary",
          config.color === "accent" && "bg-accent/10 text-accent",
          config.color === "success" && "bg-success/10 text-success",
          config.color === "destructive" && "bg-destructive/10 text-destructive",
        )}>
          <config.icon className="w-5 h-5" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-semibold text-foreground">{alert.title}</h4>
            {!alert.read && (
              <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" />
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
          <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            {alert.time}
          </div>
        </div>
      </div>
    </motion.div>
  );
}