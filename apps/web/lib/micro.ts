import { animate } from "motion";

/**
 * Small one-off microinteractions. Every helper is a no-op when the visitor asked
 * their device to reduce motion.
 *
 * Scale effects use the CSS `scale` property (not `transform`), so they stack on
 * top of whatever transform an element already has (hover lifts, centring) and
 * leave nothing behind when they finish.
 */

const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A quick springy "pop" for a confirmed action (check mark, badge). */
export function pop(element: Element | null | undefined, peak = 1.22): void {
  if (!element || prefersReducedMotion()) return;
  element.animate(
    [{ scale: "1" }, { scale: String(peak), offset: 0.35 }, { scale: "0.96", offset: 0.7 }, { scale: "1" }],
    { duration: 420, easing: EASE_OUT },
  );
}

/** The cart button "catching" something: a squash, then a little rebound. */
function catchBounce(element: Element): void {
  element.animate(
    [
      { scale: "1 1" },
      { scale: "1.14 0.88", offset: 0.25 },
      { scale: "0.95 1.06", offset: 0.55 },
      { scale: "1.02 0.99", offset: 0.8 },
      { scale: "1 1" },
    ],
    { duration: 520, easing: "ease-out" },
  );
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

let flightsInAir = 0;

/** True while a dish photo is on its way to the cart (the cart button waits to react). */
export function isFlyingToCart(): boolean {
  return flightsInAir > 0;
}

type FlyOptions = {
  /** Corner radius of the source photo, so the copy starts out identical. */
  radius?: number;
  /** The real photo on the page; it dips slightly as if picked up. */
  source?: Element | null;
};

/**
 * Throws a copy of a dish photo into the floating cart button: it lifts, travels on
 * a gravity-like arc while turning into a circle, and drops into the button, which
 * squashes as it catches it and pops its badge. The copy is throwaway, so the source
 * may already be gone (e.g. the dish sheet that just closed).
 */
export async function flyToCart(photoSrc: string, from: DOMRect, options: FlyOptions = {}): Promise<void> {
  if (prefersReducedMotion() || !photoSrc || from.width === 0) return;
  flightsInAir += 1;
  try {
    // The cart button is hidden while the dish sheet is open; give React a frame or two.
    let target: HTMLElement | null = null;
    for (let tries = 0; tries < 6 && !target; tries += 1) {
      await nextFrame();
      const fab = document.querySelector<HTMLElement>(".cart-fab");
      // offsetParent is always null for a fixed element, so check its box instead.
      if (fab && fab.getClientRects().length > 0) target = fab;
    }
    if (!target) return;

    const to = target.getBoundingClientRect();
    const radius = options.radius ?? 14;
    const size = Math.min(from.width, from.height);
    const startX = from.left + (from.width - size) / 2;
    const startY = from.top + (from.height - size) / 2;
    const dx = to.left + to.width / 2 - (startX + size / 2);
    const dy = to.top + to.height / 2 - (startY + size / 2);
    const endScale = (to.width * 0.42) / size;

    // Longer throws take a little longer; the arc rises more on long throws.
    const distance = Math.hypot(dx, dy);
    const duration = Math.min(0.9, Math.max(0.6, 0.42 + distance / 2200));
    const lift = Math.min(110, 50 + distance * 0.08);

    if (options.source) {
      options.source.animate([{ scale: "0.92", opacity: 0.55 }, { scale: "1", opacity: 1 }], {
        duration: 480,
        easing: EASE_OUT,
      });
    }

    const ghost = document.createElement("img");
    ghost.src = photoSrc;
    ghost.alt = "";
    ghost.setAttribute("aria-hidden", "true");
    ghost.className = "fly-to-cart";
    Object.assign(ghost.style, {
      left: `${startX}px`,
      top: `${startY}px`,
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: `${radius}px`,
    });
    document.body.append(ghost);
    // Safety net: background tabs pause animation frames, so never leave the copy behind.
    const cleanup = setTimeout(() => ghost.remove(), 2000);

    try {
      await animate(
        ghost,
        {
          // Horizontal travel eases in and out; vertical goes up then falls, like a throw.
          x: [0, dx],
          y: [0, -lift, dy],
          scale: [1, 1.06, endScale],
          borderRadius: [`${radius}px`, `${radius + 6}px`, `${size / 2}px`],
          boxShadow: [
            "0 6px 14px -8px rgba(27, 23, 21, 0.35)",
            "0 26px 40px -18px rgba(27, 23, 21, 0.5)",
            "0 6px 12px -6px rgba(27, 23, 21, 0.4)",
          ],
          opacity: [1, 1, 0],
        },
        {
          duration,
          x: { duration, ease: [0.45, 0, 0.3, 1] },
          y: { duration, times: [0, 0.36, 1], ease: ["easeOut", [0.55, 0, 0.9, 0.5]] },
          scale: { duration, times: [0, 0.16, 1], ease: ["easeOut", [0.5, 0, 0.75, 0.6]] },
          borderRadius: { duration, times: [0, 0.16, 1] },
          boxShadow: { duration, times: [0, 0.3, 1] },
          opacity: { duration, times: [0, 0.86, 1], ease: "linear" },
        },
      );
    } finally {
      clearTimeout(cleanup);
      ghost.remove();
    }

    catchBounce(target);
    pop(target.querySelector(".cart-fab__badge"), 1.5);
  } finally {
    flightsInAir -= 1;
  }
}

/** Buttons that sink slightly while pressed (tap feedback, mostly felt on phones). */
const PRESSABLE = [
  ".pill",
  ".site-header__order",
  ".site-header__toggle",
  ".icon-button",
  ".cart-fab",
  ".cart-sheet__checkout",
  ".cart-line__step",
  ".dish-sheet__add",
  ".dish-sheet__spice",
  ".dish-sheet__step",
  ".dish-sheet__close",
  ".menu-dish__add",
  ".menu-place__change",
  ".menu-categories__item",
  ".category-tile",
  ".hero-carousel__arrow",
  ".order-dialog__choice",
  ".order-dialog__branch",
  ".order-dialog__back",
].join(", ");

/**
 * Press feedback for every button above, through one delegated listener, so it also
 * covers buttons that mount later. Returns a function that removes it.
 */
export function installPressFeedback(): () => void {
  if (typeof window === "undefined") return () => {};

  let pressed: { element: HTMLElement; animation: Animation } | null = null;

  function release() {
    if (!pressed) return;
    const { element, animation } = pressed;
    pressed = null;
    animation.cancel();
    element.animate([{ scale: "0.96" }, { scale: "1.015", offset: 0.6 }, { scale: "1" }], {
      duration: 260,
      easing: EASE_OUT,
    });
  }

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || prefersReducedMotion()) return;
    const element = (event.target as Element | null)?.closest<HTMLElement>(PRESSABLE);
    if (!element || element.matches(":disabled")) return;
    release();
    const animation = element.animate([{ scale: "1" }, { scale: "0.96" }], {
      duration: 110,
      easing: "ease-out",
      fill: "forwards",
    });
    pressed = { element, animation };
  }

  document.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  window.addEventListener("blur", release);
  return () => {
    document.removeEventListener("pointerdown", onPointerDown);
    document.removeEventListener("pointerup", release);
    document.removeEventListener("pointercancel", release);
    window.removeEventListener("blur", release);
  };
}
