/**
 * Shared tone vocabulary used by every Factory composite component.
 *
 * Tones map to the same colour ramps used by the design system (`packages/ui`):
 * - default  — muted/neutral
 * - primary  — brand primary
 * - info     — blue
 * - success  — green
 * - warning  — yellow
 * - danger   — red
 *
 * The class strings below produce the same visual treatments used in every
 * page header icon, status banner border, mini-KPI accent, and badge.
 */

export type Tone = "default" | "primary" | "info" | "success" | "warning" | "danger";

export const toneSurface: Record<Tone, string> = {
  default: "bg-muted text-foreground ring-border",
  primary: "bg-primary/10 text-primary dark:text-busy-foreground ring-primary/20",
  info: "bg-info/10 text-info-foreground ring-info/20 dark:text-info-foreground",
  success: "bg-success/10 text-success-foreground ring-success/20 dark:text-success-foreground",
  warning: "bg-warning/10 text-warning-foreground ring-warning/20 dark:text-warning-foreground",
  danger: "bg-danger/10 text-danger-foreground ring-danger/20 dark:text-danger-foreground",
};

export const toneSoft: Record<Tone, string> = {
  default: "bg-muted/40 text-foreground",
  primary: "bg-primary/10 text-primary dark:text-busy-foreground",
  info: "bg-info/10 text-info-foreground dark:text-info-foreground",
  success: "bg-success/10 text-success-foreground dark:text-success-foreground",
  warning: "bg-warning/10 text-warning-foreground dark:text-warning-foreground",
  danger: "bg-danger/10 text-danger-foreground dark:text-danger-foreground",
};

export const toneText: Record<Tone, string> = {
  default: "text-foreground",
  primary: "text-primary dark:text-busy-foreground",
  info: "text-info-foreground dark:text-info-foreground",
  success: "text-success-foreground dark:text-success-foreground",
  warning: "text-warning-foreground dark:text-warning-foreground",
  danger: "text-danger-foreground dark:text-danger-foreground",
};

export const toneBanner: Record<Tone, string> = {
  default: "border-border bg-muted/40 text-foreground",
  primary: "border-primary/30 bg-primary/[0.06] text-primary dark:text-busy-foreground",
  info: "border-info/30 bg-info/[0.06] text-info-foreground dark:text-info-foreground",
  success: "border-success/30 bg-success/[0.06] text-success-foreground",
  warning: "border-warning/30 bg-warning/[0.06] text-warning-foreground dark:text-warning-foreground",
  danger: "border-danger/30 bg-danger/[0.06] text-danger-foreground dark:text-danger-foreground",
};

export const toneRowBg: Record<Tone, string> = {
  default: "",
  primary: "[--table-row-surface:color-mix(in_oklab,var(--primary)_4%,var(--card))] [--table-row-hover-surface:color-mix(in_oklab,var(--primary)_7%,var(--card))]",
  info: "[--table-row-surface:color-mix(in_oklab,var(--info)_4%,var(--card))] [--table-row-hover-surface:color-mix(in_oklab,var(--info)_7%,var(--card))]",
  success: "[--table-row-surface:color-mix(in_oklab,var(--success)_4%,var(--card))] [--table-row-hover-surface:color-mix(in_oklab,var(--success)_7%,var(--card))]",
  warning: "[--table-row-surface:color-mix(in_oklab,var(--warning)_4%,var(--card))] [--table-row-hover-surface:color-mix(in_oklab,var(--warning)_7%,var(--card))]",
  danger: "[--table-row-surface:color-mix(in_oklab,var(--danger)_4%,var(--card))] [--table-row-hover-surface:color-mix(in_oklab,var(--danger)_7%,var(--card))]",
};

export const toneBadge: Record<Tone, string> = {
  default: "border-border bg-muted text-muted-foreground",
  primary: "border-primary/30 bg-primary/10 text-primary dark:text-busy-foreground",
  info: "border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground",
  success: "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground",
  warning: "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground",
  danger: "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground",
};
