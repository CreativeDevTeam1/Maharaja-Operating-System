/**
 * Shared semantic tone system for the Maharaja UI.
 *
 * Use `Tone` to describe the semantic intent (`success`, `warning`, etc.) and
 * pick the appropriate class map for the surface you're rendering on:
 *
 * - `toneIcon[tone]` — icon square / chip background + foreground
 * - `toneBadge[tone]` — outlined pill (border + bg + text)
 * - `toneStyles[tone]` — full surface variants (bg/text/ring/header)
 *
 * `KpiTone` is the narrower subset used by KPI tiles (no `info`/`muted`).
 */
export type Tone = "default" | "warning" | "danger" | "success" | "info" | "muted";

export type KpiTone = Extract<Tone, "default" | "warning" | "danger" | "success">;

export const toneBadge: Record<Tone, string> = {
  default: "border-border bg-muted text-foreground",
  muted: "border-border bg-muted text-muted-foreground",
  success: "border-success/15 bg-success/[0.05] text-success-foreground dark:text-success-foreground",
  warning: "border-warning/15 bg-warning/[0.05] text-warning-foreground dark:text-warning-foreground",
  danger: "border-danger/15 bg-danger/[0.05] text-danger-foreground dark:text-danger-foreground",
  info: "border-info/15 bg-info/[0.05] text-info-foreground dark:text-info-foreground",
};

export const toneIcon: Record<Tone, string> = {
  default: "bg-muted text-muted-foreground",
  muted: "bg-muted text-muted-foreground",
  success: "bg-success/[0.08] text-success-foreground dark:text-success-foreground",
  warning: "bg-warning/[0.08] text-warning-foreground dark:text-warning-foreground",
  danger: "bg-danger/[0.08] text-danger-foreground dark:text-danger-foreground",
  info: "bg-info/[0.08] text-info-foreground dark:text-info-foreground",
};

export const toneStyles: Record<KpiTone, { bg: string; text: string; ring: string; header: string }> = {
  default: { bg: "bg-muted", text: "text-foreground", ring: "ring-border", header: "bg-muted/40" },
  success: { bg: "bg-success/10", text: "text-success-foreground dark:text-success-foreground", ring: "ring-success/20", header: "bg-success/5" },
  warning: { bg: "bg-warning/10", text: "text-warning-foreground dark:text-warning-foreground", ring: "ring-warning/25", header: "bg-warning/5" },
  danger: { bg: "bg-danger/10", text: "text-danger-foreground dark:text-danger-foreground", ring: "ring-danger/25", header: "bg-danger/5" },
};
