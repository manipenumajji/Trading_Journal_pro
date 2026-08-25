import { cn } from "@/lib/utils";
import { ReactNode } from "react";

export function KpiCard({
  label,
  value,
  delta,
  icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  delta?: string;
  icon?: ReactNode;
  tone?: "default" | "profit" | "loss";
}) {
  return (
    <div className="group card-hover relative overflow-hidden rounded-2xl border border-border bg-card p-5">
      <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="flex items-start justify-between">
        <div className="text-xs uppercase tracking-wider text-muted-foreground font-medium">{label}</div>
        {icon && <div className="text-muted-foreground/70">{icon}</div>}
      </div>
      <div
        className={cn(
          "mt-3 text-3xl font-display font-semibold tracking-tight tabular-nums",
          tone === "profit" && "text-profit",
          tone === "loss" && "text-loss",
        )}
      >
        {value}
      </div>
      {delta && (
        <div className={cn(
          "mt-2 text-xs font-medium",
          tone === "profit" && "text-profit",
          tone === "loss" && "text-loss",
          tone === "default" && "text-muted-foreground",
        )}>
          {delta}
        </div>
      )}
    </div>
  );
}
