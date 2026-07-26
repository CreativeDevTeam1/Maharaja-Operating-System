import { chartColorPreset } from "./chart-colors";

export const maharajaTokens = {
  layout: {
    tableCardViewportHeight: "32rem",
    tableHeaderHeight: "3rem",
    tablePaginationHeight: "4rem",
    tableCardShellHeight: "44rem"
  },
  color: {
    foreground: "oklch(0.147 0.004 49.3)",
    background: "oklch(1 0 0)",
    primary: "oklch(0.553 0.195 38.402)",
    primaryForeground: "oklch(0.98 0.016 73.684)",
    accent: "oklch(0.553 0.195 38.402)",
    muted: "oklch(0.96 0.002 17.2)",
    border: "oklch(0.922 0.005 34.3)",
    tableRow: {
      default: "var(--table-row-background)",
      hover: "var(--table-row-hover-background)",
      selected: "var(--table-row-selected-background)"
    },
    status: {
      info: "var(--info)",
      infoForeground: "var(--info-foreground)",
      success: "var(--success)",
      successForeground: "var(--success-foreground)",
      warning: "var(--warning)",
      warningForeground: "var(--warning-foreground)",
      danger: "var(--danger)",
      dangerForeground: "var(--danger-foreground)",
      busy: "var(--busy)",
      busyForeground: "var(--busy-foreground)",
      disabled: "var(--disabled)",
      disabledForeground: "var(--disabled-foreground)"
    },
    chart: chartColorPreset
  },
  radius: {
    sm: "calc(0.625rem * 0.6)",
    md: "calc(0.625rem * 0.8)",
    lg: "0.625rem"
  },
  effect: {
    brandGlow: "var(--brand-glow)",
    stickyEdgeShadow: "var(--sticky-edge-shadow)"
  },
  motion: {
    duration: {
      instant: "0ms",
      fast: "100ms",
      interactive: "150ms",
      panel: "200ms",
      emphasis: "300ms",
      status: "1000ms",
      skeleton: "1800ms"
    },
    easing: {
      linear: "linear",
      standard: "cubic-bezier(0.2, 0, 0, 1)",
      enter: "cubic-bezier(0.16, 1, 0.3, 1)",
      exit: "cubic-bezier(0.4, 0, 1, 1)",
      emphasized: "cubic-bezier(0.22, 1, 0.36, 1)"
    }
  }
} as const;

export type MaharajaTokens = typeof maharajaTokens;

export { chartColorPreset } from "./chart-colors";
export type { ChartColorPreset } from "./chart-colors";
export {
  notificationPolicy,
  resolveNotificationPositions,
} from "./notification-policy";
export type {
  NotificationDirection,
  NotificationPosition,
} from "./notification-policy";
