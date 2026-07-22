# Notification Center Standard

The Notification Center is a shared platform surface. Applications must use one
central feature implementation for every role and persona instead of composing
persona-specific notification pages.

## Page composition

- Keep the page focused on browsing and managing notifications. Do not add KPI
  cards or dashboard summaries above the feed.
- Put the `View` and `Priority` filters in the feed card header, opposite the
  title at desktop widths. Center the title and filter group vertically, keep
  both controls in one horizontal row, and stack them beneath the title only
  when horizontal space is constrained.
- Do not add a second Source filter when source categories are already available
  through the View control. Do not add an unread-only switch when Unread is a
  View option.
- Loading, empty, and error states belong inside the feed card so the page
  structure remains stable.

## Notification details

- Selecting a notification opens a Design System `Sheet`; it must not navigate
  to a dedicated details page.
- Use the shared `NotificationDrawerContent`, which opens from logical `end`:
  the right in LTR and the left in RTL. Do not calculate or duplicate physical
  side classes in an application.
- Use the shared responsive width (`w-full` with `sm:max-w-2xl`) so mobile
  drawers remain edge-to-edge while larger screens provide enough room for
  message and context scanning.
- The Sheet includes the complete localized title and message, priority, source,
  category, timestamp, read state, linked workflow action, and dismiss action.
- Use the shared `SheetBody` for the independently scrollable content region.
  Keep the identity header and action footer anchored while the message and
  context scroll. Group metadata into clear, scannable rows instead of a dense
  undifferentiated block.
- Notification drawers expose exactly two persistent actions: one contextual
  workflow action and Dismiss. Render them with
  `SheetFooter layout="stacked"` so both controls inherit full width and remain
  vertically stacked at every breakpoint.
- Mark an unread notification as read when its Sheet opens. Closing the Sheet
  preserves filters and scroll context.
- Notification deep links should target the shared center with an item anchor,
  for example `/dashboard/notifications#notification-id`.

## Accessibility and motion

- Notification rows are buttons with `aria-haspopup="dialog"` and expose their
  expanded state.
- Rely on the shared Radix Sheet for modal semantics, focus trapping, Escape and
  overlay dismissal. Restore focus to the originating notification row when the
  Sheet closes.
- Sheet motion uses the shared motion duration and easing tokens. The global
  reduced-motion rule collapses the transition when
  `prefers-reduced-motion: reduce` is active.
- Keep the Sheet body independently scrollable and its actions reachable at all
  supported viewport sizes.
- Preserve a minimum 44px target for both persistent drawer actions and keep the
  primary workflow action first in reading order.

## Required verification

Changes to this pattern must cover LTR and RTL logical sides, keyboard focus
containment/restoration, notification actions, loading/empty/error states, and
desktop/mobile layouts in automated tests. The `UI/NotificationDrawer` stories
are the canonical notification direction and composition contract.
