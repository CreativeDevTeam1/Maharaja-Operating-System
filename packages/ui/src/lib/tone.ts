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
  success: "border-green-500/15 bg-green-500/[0.05] text-green-700 dark:text-green-500",
  warning: "border-yellow-500/15 bg-yellow-500/[0.05] text-yellow-700 dark:text-yellow-500",
  danger: "border-red-500/15 bg-red-500/[0.05] text-red-700 dark:text-red-500",
  info: "border-blue-500/15 bg-blue-500/[0.05] text-blue-700 dark:text-blue-500",
};

export const toneIcon: Record<Tone, string> = {
  default: "bg-muted text-muted-foreground",
  muted: "bg-muted text-muted-foreground",
  success: "bg-green-500/[0.08] text-green-600 dark:text-green-500",
  warning: "bg-yellow-500/[0.08] text-yellow-600 dark:text-yellow-500",
  danger: "bg-red-500/[0.08] text-red-600 dark:text-red-500",
  info: "bg-blue-500/[0.08] text-blue-600 dark:text-blue-500",
};

export const toneStyles: Record<KpiTone, { bg: string; text: string; ring: string; header: string }> = {
  default: { bg: "bg-muted", text: "text-foreground", ring: "ring-border", header: "bg-muted/40" },
  success: { bg: "bg-green-500/10", text: "text-green-600 dark:text-green-400", ring: "ring-green-500/20", header: "bg-green-500/5" },
  warning: { bg: "bg-yellow-500/10", text: "text-yellow-700 dark:text-yellow-400", ring: "ring-yellow-500/25", header: "bg-yellow-500/5" },
  danger: { bg: "bg-red-500/10", text: "text-red-600 dark:text-red-400", ring: "ring-red-500/25", header: "bg-red-500/5" },
};
