/**
 * POS touch-target scale. POS-only: the shared @maharaja/ui sizes are desktop
 * sizes (h-8 to h-10), too small for a tablet at the counter.
 * Apply on top of a Button/Input via className.
 */
export const touch = {
  /** Smallest tappable control: 44px, the minimum for a finger. */
  control: "h-11 min-w-11 text-sm",
  /** Default for POS forms and dialogs: 48px. */
  comfortable: "h-12 min-w-12 text-base",
  /** One primary action per screen (Pay, Sign in, Install): 56px. */
  primary: "h-14 min-w-14 text-base font-semibold",
} as const;

export const TOUCH_PX = { control: 44, comfortable: 48, primary: 56 } as const;
