"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { RollingNumber, TickingNumber } from "@/components/motion-number";
import { BRANCHES } from "@/lib/branches";
import type { WebLanguage } from "@/lib/language";
import { MENU_DISHES, SPICE_OPTIONS, type SpiceOptionId } from "@/lib/menu-data";
import {
  type OrderLine,
  formatOrderEgp,
  orderLineCount,
  orderLineTotal,
  readOrderSession,
  setOrderLineQuantity,
} from "@/lib/order-session";

const copy = {
  ar: {
    dialog: "طلبك",
    title: "طلبك",
    items: (n: number) => (n === 1 ? "منتج واحد" : n === 2 ? "منتجين" : `${n} منتجات`),
    close: "إغلاق السلة",
    pickupFrom: "استلام من",
    deliveryFrom: "توصيل من",
    each: "للقطعة",
    decrease: "تقليل الكمية",
    increase: "زيادة الكمية",
    remove: "إزالة",
    quantity: "الكمية",
    total: "الإجمالي",
    checkout: "إتمام الطلب",
    emptyTitle: "سلتك فاضية",
    emptyText: "اختار طبق من القائمة عشان تبدأ طلبك.",
    keepBrowsing: "كمّل التصفح",
  },
  en: {
    dialog: "Your order",
    title: "Your order",
    items: (n: number) => `${n} ${n === 1 ? "item" : "items"}`,
    close: "Close cart",
    pickupFrom: "Pickup from",
    deliveryFrom: "Delivery from",
    each: "each",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    remove: "Remove",
    quantity: "Quantity",
    total: "Total",
    checkout: "Checkout",
    emptyTitle: "Your cart is empty",
    emptyText: "Pick a dish from the menu to start your order.",
    keepBrowsing: "Keep browsing",
  },
} as const;

function spiceLabel(spiceId: SpiceOptionId): string {
  return SPICE_OPTIONS.find((option) => option.id === spiceId)?.label ?? "";
}

function dishName(dishId: string): string {
  return MENU_DISHES.find((dish) => dish.id === dishId)?.name ?? dishId;
}

function dishPhoto(dishId: string): string | undefined {
  return MENU_DISHES.find((dish) => dish.id === dishId)?.image.small;
}

type Place = { type: "pickup" | "delivery"; branch: string };

function readPlace(language: WebLanguage): Place | null {
  const session = readOrderSession();
  if (!session.branchId || !session.orderType) return null;
  const branch = BRANCHES.find((item) => item.id === session.branchId);
  return { type: session.orderType, branch: branch ? branch.name[language] : session.branchId };
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 12h12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 6v12M6 12h12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 7h14M10 7V5.5A1.5 1.5 0 0 1 11.5 4h1A1.5 1.5 0 0 1 14 5.5V7M7 7l.8 11.2A2 2 0 0 0 9.8 20h4.4a2 2 0 0 0 2-1.8L17 7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7.5h16l-1 13H5zM8.5 8V6a3.5 3.5 0 0 1 7 0v2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type CartSheetProps = {
  language: WebLanguage;
  lines: OrderLine[];
  onClose: () => void;
  onPlaceOrder: () => void;
};

export function CartSheet({ language, lines, onClose, onPlaceOrder }: CartSheetProps) {
  const text = copy[language];
  const dialogRef = useRef<HTMLDivElement>(null);
  const [place] = useState<Place | null>(() => readPlace(language));
  const count = orderLineCount(lines);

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
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function handlePlaceOrder() {
    if (!lines.length) return;
    onPlaceOrder();
  }

  return (
    <>
      <button type="button" className="cart-sheet__backdrop" aria-hidden="true" tabIndex={-1} onClick={onClose} />
      <div ref={dialogRef} className="cart-sheet" role="dialog" aria-modal="true" aria-label={text.dialog} tabIndex={-1}>
        <div className="cart-sheet__handle" aria-hidden="true" />

        <header className="cart-sheet__header">
          <div className="cart-sheet__heading">
            <h2 className="cart-sheet__title">{text.title}</h2>
            {count > 0 ? <span className="cart-sheet__count">{text.items(count)}</span> : null}
          </div>
          <button type="button" className="cart-sheet__close" aria-label={text.close} onClick={onClose}>
            <CloseIcon />
          </button>
        </header>

        {place && count > 0 ? (
          <p className="cart-sheet__place-info">
            <span className="cart-sheet__place-dot" aria-hidden="true" />
            {place.type === "pickup" ? text.pickupFrom : text.deliveryFrom} <strong>{place.branch}</strong>
          </p>
        ) : null}

        {count === 0 ? (
          <div className="cart-sheet__empty">
            <span className="cart-sheet__empty-icon">
              <BagIcon />
            </span>
            <p className="cart-sheet__empty-title">{text.emptyTitle}</p>
            <p className="cart-sheet__empty-text">{text.emptyText}</p>
            <button type="button" className="pill pill--outline cart-sheet__empty-action" onClick={onClose}>
              {text.keepBrowsing}
            </button>
          </div>
        ) : (
          <>
            <ul className="cart-sheet__list">
              {/* Removed lines fold away instead of vanishing; the rest slide up into place. */}
              <AnimatePresence initial={false}>
              {lines.map((line) => {
                const key = line.spiceId ? `${line.dishId}:${line.spiceId}` : line.dishId;
                const name = dishName(line.dishId);
                return (
                  <motion.li
                    key={key}
                    className="cart-line"
                    layout="position"
                    exit={{
                      opacity: 0,
                      height: 0,
                      paddingTop: 0,
                      paddingBottom: 0,
                      marginBottom: "-0.625rem",
                      scale: 0.96,
                      transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1] },
                    }}
                  >
                    <span className="cart-line__thumb" aria-hidden="true">
                      {dishPhoto(line.dishId) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={dishPhoto(line.dishId)} alt="" width={300} height={300} loading="lazy" />
                      ) : null}
                    </span>
                    <div className="cart-line__info">
                      <p className="cart-line__name">
                        <bdi lang="en">{name}</bdi>
                      </p>
                      <p className="cart-line__meta">
                        {line.spiceId ? (
                          <span className="cart-line__spice" lang="en" dir="ltr">
                            {spiceLabel(line.spiceId)}
                          </span>
                        ) : null}
                        <span className="cart-line__each">
                          <span lang="en" dir="ltr">{formatOrderEgp(line.unitPrice)}</span> {text.each}
                        </span>
                      </p>
                      <div className="cart-line__stepper" role="group" aria-label={`${text.quantity}: ${name}`}>
                        <button
                          type="button"
                          className={line.quantity === 1 ? "cart-line__step cart-line__step--remove" : "cart-line__step"}
                          aria-label={line.quantity === 1 ? `${text.remove} ${name}` : text.decrease}
                          onClick={() => {
                            const removing = line.quantity === 1;
                            setOrderLineQuantity(line.dishId, line.spiceId, line.quantity - 1);
                            // The button disappears with its line; keep focus inside the cart.
                            if (removing) dialogRef.current?.focus();
                          }}
                        >
                          {line.quantity === 1 ? <TrashIcon /> : <MinusIcon />}
                        </button>
                        <span className="cart-line__qty">
                          <RollingNumber value={line.quantity} />
                          <span className="visually-hidden" aria-live="polite">
                            {line.quantity}
                          </span>
                        </span>
                        <button
                          type="button"
                          className="cart-line__step"
                          aria-label={text.increase}
                          onClick={() => setOrderLineQuantity(line.dishId, line.spiceId, line.quantity + 1)}
                        >
                          <PlusIcon />
                        </button>
                      </div>
                    </div>
                    <RollingNumber
                      className="cart-line__total"
                      value={line.unitPrice * line.quantity}
                      format={formatOrderEgp}
                    />
                  </motion.li>
                );
              })}
              </AnimatePresence>
            </ul>

            <footer className="cart-sheet__footer">
              <div className="cart-sheet__sum">
                <span>{text.total}</span>
                <TickingNumber value={orderLineTotal(lines)} format={formatOrderEgp} />
              </div>
              <button type="button" className="cart-sheet__checkout" onClick={handlePlaceOrder}>
                <span>{text.checkout}</span>
                <svg className="cart-sheet__checkout-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </footer>
          </>
        )}
      </div>
    </>
  );
}
