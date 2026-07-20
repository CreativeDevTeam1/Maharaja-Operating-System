import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@maharaja/ui/lib/utils";

export type MetricTone = "default" | "success" | "warning" | "danger" | "info";

export function Metric({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  tone?: MetricTone;
}) {
  return (
    <div className="rounded-md border border-border/60 p-2.5 sm:p-3">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md",
            tone === "success" && "bg-success/10 text-success-foreground dark:text-success-foreground",
            tone === "warning" && "bg-warning/10 text-warning-foreground dark:text-warning-foreground",
            tone === "danger" && "bg-danger/10 text-danger-foreground dark:text-danger-foreground",
            tone === "info" && "bg-info/10 text-info-foreground dark:text-info-foreground",
            tone === "default" && "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-3.5" />
        </span>
        <p className="text-[11px] text-muted-foreground sm:text-xs">{label}</p>
      </div>
      <div className="mt-2 break-words font-mono text-sm font-semibold tabular-nums text-foreground sm:mt-3">{value}</div>
    </div>
  );
}
