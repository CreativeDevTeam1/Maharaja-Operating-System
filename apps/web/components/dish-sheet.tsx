"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { RollingNumber } from "@/components/motion-number";
import type { WebLanguage } from "@/lib/language";
import type { MenuDish, SpiceOptionId } from "@/lib/menu-data";
import { flyToCart } from "@/lib/micro";
import { addOrderLine, formatOrderEgp } from "@/lib/order-session";

const copy = {
  ar: {
    close: "إغلاق",
    spice: "درجة الحرارة",
    quantity: "الكمية",
    decrease: "تقليل الكمية",
    increase: "زيادة الكمية",
    add: "أضف للطلب",
  },
  en: {
    close: "Close",
    spice: "Spice level",
    quantity: "Quantity",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    add: "Add to order",
  },
} as const;

const MAX_QUANTITY = 20;
const DESKTOP_QUERY = "(min-width: 45rem)";

function subscribeViewport(callback: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function isDesktopViewport() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

type DishSheetProps = {
  dish: MenuDish;
  language: WebLanguage;
  initialSpice: SpiceOptionId;
  onClose: () => void;
  /** Runs after the dish is in the order, once the sheet has closed. */
  onAdded?: () => void;
};

export function DishSheet({ dish, language, initialSpice, onClose, onAdded }: DishSheetProps) {
  const text = copy[language];
  const dialogRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const reducedMotion = useReducedMotion();
  const desktop = useSyncExternalStore(subscribeViewport, isDesktopViewport, () => false);
  const dragOffset = useMotionValue(0);
  const dragTranslate = useTransform(dragOffset, (value) => `0px ${value}px`);
  // The sheet remounts for each dish, so the initial values are enough.
  const [spice, setSpice] = useState<SpiceOptionId>(initialSpice);
  const [quantity, setQuantity] = useState(1);
  // Use a single transform so the browser can composite the entire slide.
  const closedTransform = !desktop ? "translateY(100%)" : language === "ar"
      ? "translateX(calc(-100% - 0.75rem))"
      : "translateX(calc(100% + 0.75rem))";

  useEffect(() => {
    dragOffset.set(0);
  }, [desktop, dragOffset]);

  // Marks the sheet as leaving so the cart button can come back while it animates out.
  const close = useCallback(() => {
    dialogRef.current?.setAttribute("data-closing", "");
    onClose();
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let gesture: { x: number; y: number; lastY: number; time: number; velocity: number; dragging: boolean } | null = null;
    let settle: ReturnType<typeof animate> | undefined;

    function onStart(event: TouchEvent) {
      if (window.matchMedia("(min-width: 45rem)").matches || event.touches.length !== 1 || dialog?.hasAttribute("data-closing")) return;
      const target = event.target as HTMLElement;
      if (target.closest("button, input, select, textarea, a")) return;
      const body = target.closest(".dish-sheet__body");
      if (body && body.scrollTop > 0) return;
      settle?.stop();
      const touch = event.touches[0];
      gesture = { x: touch.clientX, y: touch.clientY - dragOffset.get(), lastY: touch.clientY, time: performance.now(), velocity: 0, dragging: false };
    }

    function onMove(event: TouchEvent) {
      if (!gesture || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const distance = touch.clientY - gesture.y;
      if (!gesture.dragging) {
        if (Math.abs(distance) < 8) return;
        if (distance < 0 || Math.abs(touch.clientX - gesture.x) > distance) {
          gesture = null;
          return;
        }
        gesture.dragging = true;
      }
      event.preventDefault();
      const now = performance.now();
      gesture.velocity = (touch.clientY - gesture.lastY) / Math.max(1, now - gesture.time);
      gesture.lastY = touch.clientY;
      gesture.time = now;
      dragOffset.set(Math.max(0, distance));
    }

    function finish(cancelled = false) {
      if (!gesture) return;
      const distance = dragOffset.get();
      const fastSwipe = performance.now() - gesture.time < 100 && gesture.velocity > 0.5 && distance > 32;
      const threshold = Math.min(120, (dialog?.clientHeight ?? 600) * 0.2);
      if (!cancelled && gesture.dragging && (distance > threshold || fastSwipe)) {
        close();
      } else {
        settle = animate(dragOffset, 0, { duration: reducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] });
      }
      gesture = null;
    }

    const onEnd = () => finish();
    const onCancel = () => finish(true);
    dialog.addEventListener("touchstart", onStart, { passive: true });
    dialog.addEventListener("touchmove", onMove, { passive: false });
    dialog.addEventListener("touchend", onEnd);
    dialog.addEventListener("touchcancel", onCancel);
    return () => {
      settle?.stop();
      dialog.removeEventListener("touchstart", onStart);
      dialog.removeEventListener("touchmove", onMove);
      dialog.removeEventListener("touchend", onEnd);
      dialog.removeEventListener("touchcancel", onCancel);
    };
  }, [close, dragOffset, reducedMotion]);

  useLayoutEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + scrollbarWidth}px`;
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
    };
  }, []);

  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close]);

  function handleAdd() {
    // Measure the photo before the sheet closes, then fly a copy of it into the cart.
    const photo = photoRef.current;
    const from = photo?.getBoundingClientRect();
    addOrderLine({
      dishId: dish.id,
      spiceId: dish.spiceOptions ? spice : undefined,
      unitPrice: dish.price,
      quantity,
    });
    close();
    onAdded?.();
    if (photo && from) void flyToCart(photo.currentSrc || dish.image.large, from, { radius: 18 });
  }

  return (
    <>
      <motion.button
        type="button"
        className="dish-sheet__backdrop"
        aria-hidden="true"
        tabIndex={-1}
        onClick={close}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: reducedMotion ? 0 : 0.28 } }}
        exit={{ opacity: 0, transition: { duration: reducedMotion ? 0 : 0.24 } }}
      />
      <motion.div
        ref={dialogRef}
        className="dish-sheet"
        style={{ translate: dragTranslate }}
        role="dialog"
        aria-modal="true"
        aria-label={dish.name}
        tabIndex={-1}
        initial={{ transform: reducedMotion ? "none" : closedTransform }}
        animate={{ transform: "translate(0px, 0px)", transition: { duration: reducedMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] } }}
        exit={{ transform: reducedMotion ? "none" : closedTransform, transition: { duration: reducedMotion ? 0 : 0.28, ease: [0.4, 0, 1, 1] } }}
      >
        <div className="dish-sheet__drag-area" aria-hidden="true">
          <div className="dish-sheet__handle" />
        </div>

        <div className="dish-sheet__body">
          <div className="dish-sheet__media" data-category={dish.category}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={photoRef} className="dish-sheet__img" src={dish.image.large} alt={dish.name} width={600} height={600} decoding="async" />
            <button type="button" className="dish-sheet__close" aria-label={text.close} onClick={close}>
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="dish-sheet__copy">
            <h2 className="dish-sheet__name">
              <bdi lang="en">{dish.name}</bdi>
            </h2>
            <p className="dish-sheet__price">
              <span lang="en" dir="ltr">
                {dish.price} EGP
              </span>
            </p>
            {dish.description ? <p className="dish-sheet__description">{dish.description[language]}</p> : null}
          </div>

          {dish.spiceOptions ? (
            <fieldset className="dish-sheet__group">
              <legend className="dish-sheet__legend">{text.spice}</legend>
              <div className="dish-sheet__spices" lang="en">
                {dish.spiceOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className="dish-sheet__spice"
                    aria-pressed={spice === option.id}
                    onClick={() => setSpice(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
        </div>

        <footer className="dish-sheet__footer">
          <div className="dish-sheet__stepper" role="group" aria-label={text.quantity}>
            <button
              type="button"
              className="dish-sheet__step"
              aria-label={text.decrease}
              disabled={quantity <= 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 12h12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </button>
            <span className="dish-sheet__qty">
              <RollingNumber value={quantity} />
              <span className="visually-hidden" aria-live="polite">
                {quantity}
              </span>
            </span>
            <button
              type="button"
              className="dish-sheet__step"
              aria-label={text.increase}
              disabled={quantity >= MAX_QUANTITY}
              onClick={() => setQuantity((value) => Math.min(MAX_QUANTITY, value + 1))}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 6v12M6 12h12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <button type="button" className="dish-sheet__add" onClick={handleAdd}>
            <span>{text.add}</span>
            <RollingNumber className="dish-sheet__add-total" value={dish.price * quantity} format={formatOrderEgp} />
          </button>
        </footer>
      </motion.div>
    </>
  );
}
