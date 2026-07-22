/**
 * Shared chart color contract for every Maharaja application.
 *
 * Consumers use these named references instead of library defaults, raw colors,
 * or numbered palette variables. The CSS variables resolve from the active
 * light/dark theme in `@maharaja/ui/globals.css`.
 */
export const chartColorPreset = {
  semantic: {
    primary: "var(--chart-primary)",
    secondary: "var(--chart-secondary)",
    success: "var(--chart-success)",
    warning: "var(--chart-warning)",
    destructive: "var(--chart-destructive)",
    info: "var(--chart-info)",
    neutral: "var(--chart-neutral)",
  },
  categorical: [
    "var(--chart-categorical-1)",
    "var(--chart-categorical-2)",
    "var(--chart-categorical-3)",
    "var(--chart-categorical-4)",
    "var(--chart-categorical-5)",
    "var(--chart-categorical-6)",
  ],
  sequential: [
    "var(--chart-sequential-1)",
    "var(--chart-sequential-2)",
    "var(--chart-sequential-3)",
    "var(--chart-sequential-4)",
    "var(--chart-sequential-5)",
  ],
  surface: {
    background: "var(--chart-background)",
    backgroundMuted: "var(--chart-background-muted)",
    border: "var(--chart-border)",
    grid: "var(--chart-grid)",
    axis: "var(--chart-axis)",
    label: "var(--chart-label)",
    legend: "var(--chart-legend)",
    tooltipBackground: "var(--chart-tooltip-background)",
    tooltipForeground: "var(--chart-tooltip-foreground)",
    tooltipBorder: "var(--chart-tooltip-border)",
  },
  interaction: {
    hover: [
      "var(--chart-categorical-1-hover)",
      "var(--chart-categorical-2-hover)",
      "var(--chart-categorical-3-hover)",
      "var(--chart-categorical-4-hover)",
      "var(--chart-categorical-5-hover)",
      "var(--chart-categorical-6-hover)",
    ],
    active: [
      "var(--chart-categorical-1-active)",
      "var(--chart-categorical-2-active)",
      "var(--chart-categorical-3-active)",
      "var(--chart-categorical-4-active)",
      "var(--chart-categorical-5-active)",
      "var(--chart-categorical-6-active)",
    ],
  },
} as const;

export type ChartColorPreset = typeof chartColorPreset;
