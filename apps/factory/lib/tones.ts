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
  primary: "bg-primary/10 text-primary dark:text-[oklch(0.72_0.17_40)] ring-primary/20",
  info: "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400",
  success: "bg-green-500/10 text-green-800 ring-green-500/20 dark:text-green-400",
  warning: "bg-yellow-500/10 text-yellow-800 ring-yellow-500/20 dark:text-yellow-400",
  danger: "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400",
};

export const toneSoft: Record<Tone, string> = {
  default: "bg-muted/40 text-foreground",
  primary: "bg-primary/10 text-primary dark:text-[oklch(0.72_0.17_40)]",
  info: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  success: "bg-green-500/10 text-green-800 dark:text-green-400",
  warning: "bg-yellow-500/10 text-yellow-800 dark:text-yellow-400",
  danger: "bg-red-500/10 text-red-700 dark:text-red-400",
};

export const toneText: Record<Tone, string> = {
  default: "text-foreground",
  primary: "text-primary dark:text-[oklch(0.72_0.17_40)]",
  info: "text-blue-700 dark:text-blue-400",
  success: "text-green-800 dark:text-green-400",
  warning: "text-yellow-800 dark:text-yellow-400",
  danger: "text-red-700 dark:text-red-400",
};

export const toneBanner: Record<Tone, string> = {
  default: "border-border bg-muted/40 text-foreground",
  primary: "border-primary/30 bg-primary/[0.06] text-primary dark:text-[oklch(0.72_0.17_40)]",
  info: "border-blue-500/30 bg-blue-500/[0.06] text-blue-800 dark:text-blue-300",
  success: "border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300",
  warning: "border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300",
  danger: "border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300",
};

export const toneRowBg: Record<Tone, string> = {
  default: "",
  primary: "bg-primary/[0.04] hover:bg-primary/[0.07]",
  info: "bg-blue-500/[0.04] hover:bg-blue-500/[0.07]",
  success: "bg-green-500/[0.04] hover:bg-green-500/[0.07]",
  warning: "bg-yellow-500/[0.04] hover:bg-yellow-500/[0.07]",
  danger: "bg-red-500/[0.04] hover:bg-red-500/[0.07]",
};

export const toneBadge: Record<Tone, string> = {
  default: "border-border bg-muted text-muted-foreground",
  primary: "border-primary/30 bg-primary/10 text-primary dark:text-[oklch(0.72_0.17_40)]",
  info: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  success: "border-green-500/30 bg-green-500/10 text-green-800 dark:text-green-400",
  warning: "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-400",
  danger: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
};
