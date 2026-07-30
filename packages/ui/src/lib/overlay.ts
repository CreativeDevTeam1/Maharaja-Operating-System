/**
 * Shared viewport-containment contract for floating and modal surfaces.
 *
 * Keeping the gutter and scroll boundary here prevents overlays from drifting
 * into page-specific breakpoint fixes as new modules are added.
 */
const OVERLAY_COLLISION_PADDING = 16
const OVERLAY_VIEWPORT_WIDTH_CLASS = "max-w-[calc(100vw-2rem)]"
const OVERLAY_VIEWPORT_SCROLL_CLASS =
  "max-h-[calc(100dvh-2rem)] overflow-x-hidden overflow-y-auto overscroll-contain"

export {
  OVERLAY_COLLISION_PADDING,
  OVERLAY_VIEWPORT_SCROLL_CLASS,
  OVERLAY_VIEWPORT_WIDTH_CLASS,
}
