"use client";

import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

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
  // The sheet remounts for each dish, so the initial values are enough.
  const [spice, setSpice] = useState<SpiceOptionId>(initialSpice);
  const [quantity, setQuantity] = useState(1);
  // Where the sheet springs in from: the side on desktop (the reading end), the bottom on phones.
  const [offset] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia("(min-width: 45rem)").matches) return { x: 0, y: 90 };
    return { x: document.documentElement.dir === "rtl" ? -70 : 70, y: 0 };
  });

  // Marks the sheet as leaving so the cart button can come back while it animates out.
  const close = useCallback(() => {
    dialogRef.current?.setAttribute("data-closing", "");
    onClose();
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    dialogRef.current?.focus();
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
        animate={{ opacity: 1, transition: { duration: 0.3 } }}
        exit={{ opacity: 0, transition: { duration: 0.22 } }}
      />
      <motion.div
        ref={dialogRef}
        className="dish-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={dish.name}
        tabIndex={-1}
        initial={{ ...offset, opacity: 0 }}
        animate={{ x: 0, y: 0, opacity: 1, transition: { type: "spring", stiffness: 340, damping: 32, mass: 0.9 } }}
        exit={{ ...offset, opacity: 0, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
      >
        <div className="dish-sheet__handle" aria-hidden="true" />

        <div className="dish-sheet__body">
          <div className="dish-sheet__media" data-category={dish.category}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={photoRef} className="dish-sheet__img" src={dish.image.large} alt={dish.name} width={600} height={600} />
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
