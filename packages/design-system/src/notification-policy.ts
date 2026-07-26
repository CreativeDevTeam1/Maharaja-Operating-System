export type NotificationDirection = "ltr" | "rtl";

export type NotificationPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

/**
 * Monorepo-wide notification behavior. Applications consume this policy
 * through `@maharaja/ui` rather than choosing local positions or timings.
 */
export const notificationPolicy = {
  successDurationMs: 4_500,
  transientDurationMs: 6_000,
  maximumVisiblePerChannel: 6,
  gapPx: 12,
  viewportOffsetPx: 16,
  mobileViewportOffsetPx: 8,
} as const;

/**
 * Resolve physical Sonner positions from the application's logical direction.
 * Sonner currently accepts physical positions, so this is the single boundary
 * where logical "top-end" and "bottom-end" are translated.
 */
export function resolveNotificationPositions(direction: NotificationDirection): {
  alerts: NotificationPosition;
  success: NotificationPosition;
} {
  return direction === "rtl"
    ? { alerts: "top-left", success: "bottom-left" }
    : { alerts: "top-right", success: "bottom-right" };
}
