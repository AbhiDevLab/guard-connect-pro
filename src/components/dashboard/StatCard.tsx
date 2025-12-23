import { ReactNode } from "react";
import { cn } from "@/lib/utils";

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

export function StatCard({ icon, label, value, trend, color = "primary" }: StatCardProps) {
  return (
    <div className="glass-card p-4 sm:p-6">
      <div className="flex items-start justify-between mb-2 sm:mb-4">
        <div className={cn(
          "w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center",
          color === "primary" && "bg-primary/10 text-primary",
          color === "success" && "bg-success/10 text-success",
          color === "accent" && "bg-accent/10 text-accent",
          color === "destructive" && "bg-destructive/10 text-destructive",
        )}>
          {icon}
        </div>
        {trend && (
          <span className={cn(
            "text-xs font-medium px-2 py-1 rounded-full",
            trend.isPositive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          )}>
            {trend.isPositive ? "+" : ""}{trend.value}%
          </span>
        )}
      </div>
      <p className="text-xl sm:text-2xl font-bold text-foreground mb-0.5 sm:mb-1">{value}</p>
      <p className="text-xs sm:text-sm text-muted-foreground">{label}</p>
    </div>
  );
}