import * as React from "react";
import type { LucideIcon } from "lucide-react";

export function OutcomeRow({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-border/60 px-2.5 py-2 sm:px-3 sm:py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <div className="mt-0.5 break-words font-mono text-[11px] text-muted-foreground sm:text-xs">{value}</div>
      </div>
    </div>
  );
}
