import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: "primary" | "success" | "accent" | "destructive";
}

const colorMap = {
  primary: {
    icon: "bg-primary/15 text-primary",
    glow: "shadow-primary/10",
    border: "border-primary/20",
    bar: "bg-primary/40",
  },
  success: {
    icon: "bg-success/15 text-success",
    glow: "shadow-success/10",
    border: "border-success/20",
    bar: "bg-success/40",
  },
  accent: {
    icon: "bg-accent/15 text-accent",
    glow: "shadow-accent/10",
    border: "border-accent/20",
    bar: "bg-accent/40",
  },
  destructive: {
    icon: "bg-destructive/15 text-destructive",
    glow: "shadow-destructive/10",
    border: "border-destructive/20",
    bar: "bg-destructive/40",
  },
};

export function StatCard({ icon, label, value, trend, color = "primary" }: StatCardProps) {
  const c = colorMap[color];

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-card p-5",
        "shadow-lg",
        c.border,
        c.glow,
      )}
    >
      {/* Subtle corner glow */}
      <div className={cn("absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl opacity-30", c.icon)} />

      <div className="relative flex items-start justify-between gap-3">
        {/* Icon */}
        <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", c.icon)}>
          {icon}
        </div>

        {/* Trend badge */}
        {trend && (
          <span className={cn(
            "text-xs font-semibold px-2 py-0.5 rounded-full",
            trend.isPositive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          )}>
            {trend.isPositive ? "+" : ""}{trend.value}%
          </span>
        )}
      </div>

      <div className="relative mt-4">
        <p className="text-3xl font-bold text-foreground tracking-tight">{value}</p>
        <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
      </div>

      {/* Bottom accent bar */}
      <div className={cn("absolute bottom-0 left-0 h-0.5 w-full opacity-60", c.bar)} />
    </motion.div>
  );
}
