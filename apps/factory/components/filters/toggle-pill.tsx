import * as React from "react";
import { Switch } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

export type TogglePillProps = {
  label: React.ReactNode;
  checked: boolean;
  onCheckedChange(checked: boolean): void;
  className?: string;
};

/**
 * Inline labelled switch used inside filter bars and section card headers
 * for binary toggles like "Unread only", "Partial only", "Show inactive".
 *
 * Wraps the switch in a `<label>` so clicks on the label also toggle the
 * underlying control.
 */
export function TogglePill({ label, checked, onCheckedChange, className }: TogglePillProps) {
  return (
    <label className={cn("flex h-8 cursor-pointer items-center gap-2 text-sm text-muted-foreground", className)}>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
      {label}
    </label>
  );
}
