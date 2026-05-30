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
            tone === "success" && "bg-green-500/10 text-green-700 dark:text-green-400",
            tone === "warning" && "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
            tone === "danger" && "bg-red-500/10 text-red-700 dark:text-red-400",
            tone === "info" && "bg-blue-500/10 text-blue-700 dark:text-blue-400",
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
