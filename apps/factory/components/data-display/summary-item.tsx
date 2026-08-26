import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";

export type SummaryItemTone = "default" | "success" | "warning" | "info";

export function SummaryItem({
  label,
  value,
  tone = "default",
  wide = false,
}: {
  label: string;
  value: React.ReactNode;
  tone?: SummaryItemTone;
  wide?: boolean;
}) {
  return (
    <div className={cn("min-w-0 rounded-md border border-border/60 p-2.5 sm:p-3", wide && "sm:col-span-2 lg:col-span-full")}>
      <p className="text-[11px] text-muted-foreground sm:text-xs">{label}</p>
      <div
        className={cn(
          "mt-1.5 break-words text-sm font-semibold text-foreground sm:mt-2",
          tone === "success" && "text-success-foreground dark:text-success-foreground",
          tone === "warning" && "text-warning-foreground dark:text-warning-foreground",
          tone === "info" && "text-info-foreground dark:text-info-foreground",
        )}
      >
        {value}
      </div>
    </div>
  );
}
