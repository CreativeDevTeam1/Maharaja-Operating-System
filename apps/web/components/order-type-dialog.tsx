"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { DELIVERY_BRANCH_ID, branchesByCity } from "@/lib/branches";
import type { WebLanguage } from "@/lib/language";
import type { AddressLocation } from "@/lib/google-places";
import { AddressPicker } from "./address-picker";

export type OrderType = "delivery" | "pickup";

/** Where the dialog opens: the Delivery/Pickup choice, or straight at one of them. */
export type OrderDialogStart = "choose" | OrderType;

export type OrderPlace = {
  type: OrderType;
  branchId: string;
  address?: string;
  addressLocation?: AddressLocation;
};

const copy = {
  ar: {
    title: "هتستلم طلبك إزاي؟",
    delivery: "توصيل",
    pickup: "استلام",
    deliveryHint: "توصيل لحد باب البيت",
    pickupHint: "استلام من أقرب فرع",
    close: "إغلاق",
    back: "رجوع",
    branchTitle: "اختار الفرع",
    cairo: "القاهرة",
    alexandria: "الإسكندرية",
    addressTitle: "عنوان التوصيل",
    addressLabel: "العنوان",
    addressPlaceholder: "الشارع، المنطقة",
    preparedAt: "طلبك هيتحضّر في فرع الزمالك.",
    confirmAddress: "تأكيد العنوان",
  },
  en: {
    title: "How would you like your order?",
    delivery: "Delivery",
    pickup: "Pickup",
    deliveryHint: "Delivered to your door",
    pickupHint: "Collect from the nearest branch",
    close: "Close",
    back: "Back",
    branchTitle: "Choose a branch",
    cairo: "Cairo",
    alexandria: "Alexandria",
    addressTitle: "Delivery address",
    addressLabel: "Address",
    addressPlaceholder: "Street, area",
    preparedAt: "Your order is prepared at the Zamalek branch.",
    confirmAddress: "Confirm address",
  },
} as const;

type View = "choose" | OrderType;

type OrderTypeDialogProps = {
  language: WebLanguage;
  open: boolean;
  start: OrderDialogStart;
  /** Pre-fills the current choice when the guest is changing it. */
  current?: { branchId?: string; address?: string; addressLocation?: AddressLocation };
  onDone: (place: OrderPlace) => void;
  onClose: () => void;
};

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const STEP_EASE = [0.22, 1, 0.36, 1] as const;

/** Eases its height to fit whatever is inside, so the dialog grows and shrinks smoothly. */
function AutoHeight({ children }: { children: ReactNode }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.borderBoxSize?.[0]?.blockSize ?? inner.offsetHeight);
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      className="order-dialog__body"
      initial={false}
      animate={{ height }}
      transition={{ duration: 0.32, ease: STEP_EASE }}
    >
      <div ref={innerRef} className="order-dialog__body-inner">
        {children}
      </div>
    </motion.div>
  );
}

/**
 * The whole "where is this order going" flow in one modal:
 * Delivery or Pickup → address or branch → done, without leaving the page.
 */
export function OrderTypeDialog({ language, open, start, current, onDone, onClose }: OrderTypeDialogProps) {
  const text = copy[language];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<View>(start);
  // 1 = moving forward (next step comes in from the reading side), -1 = going back.
  const [direction, setDirection] = useState<1 | -1>(1);
  const [address, setAddress] = useState(current?.address ?? "");
  const [addressLocation, setAddressLocation] = useState(current?.addressLocation);

  // Each opening starts fresh at the requested step.
  const [openedWith, setOpenedWith] = useState<{ open: boolean; start: OrderDialogStart }>({ open, start });
  if (openedWith.open !== open || openedWith.start !== start) {
    setOpenedWith({ open, start });
    if (open) {
      setView(start);
      setDirection(1);
      setAddress(current?.address ?? "");
      setAddressLocation(current?.addressLocation);
    }
  }

  function goTo(next: View) {
    setDirection(next === "choose" ? -1 : 1);
    setView(next);
  }

  // Forward slides from the inline end: right in English, left in Arabic.
  const slide = (language === "ar" ? -1 : 1) * direction * 36;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    function onBackdropClick(event: MouseEvent) {
      if (event.target === dialog) dialog?.close();
    }
    // Esc, backdrop and the Close button all end in the native close event.
    dialog.addEventListener("click", onBackdropClick);
    dialog.addEventListener("close", onClose);
    return () => {
      dialog.removeEventListener("click", onBackdropClick);
      dialog.removeEventListener("close", onClose);
    };
  }, [onClose]);

  // Move focus to the new step's heading so keyboard and screen reader users follow along.
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (open) headingRef.current?.focus();
  }, [view, open]);

  function submitAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = address.trim();
    if (!value) {
      event.currentTarget.reportValidity();
      return;
    }
    onDone({ type: "delivery", branchId: DELIVERY_BRANCH_ID, address: value, addressLocation });
  }

  const title = view === "choose" ? text.title : view === "pickup" ? text.branchTitle : text.addressTitle;

  return (
    <dialog ref={dialogRef} className="order-dialog" aria-labelledby="order-dialog-title">
      <div className="order-dialog__panel">
        <header className="order-dialog__head">
          {view !== "choose" ? (
            <button type="button" className="order-dialog__back" aria-label={text.back} onClick={() => goTo("choose")}>
              <ChevronIcon />
            </button>
          ) : null}
          <h2 id="order-dialog-title" ref={headingRef} tabIndex={-1} className="order-dialog__title">
            {title}
          </h2>
        </header>

        <AutoHeight>
          {/* Steps slide sideways: forward comes in from the reading side, Back reverses it. */}
          <AnimatePresence mode="popLayout" initial={false} custom={slide}>
            <motion.div
              key={view}
              className="order-dialog__step"
              custom={slide}
              variants={{
                enter: (x: number) => ({ x, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (x: number) => ({ x: -x, opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: STEP_EASE }}
            >
        {view === "choose" ? (
          <div className="order-dialog__choices">
            <button type="button" className="order-dialog__choice" onClick={() => goTo("delivery")}>
              <span className="order-dialog__choice-label">{text.delivery}</span>
              <span className="order-dialog__choice-hint">{text.deliveryHint}</span>
            </button>
            <button type="button" className="order-dialog__choice" onClick={() => goTo("pickup")}>
              <span className="order-dialog__choice-label">{text.pickup}</span>
              <span className="order-dialog__choice-hint">{text.pickupHint}</span>
            </button>
          </div>
        ) : null}

        {view === "pickup" ? (
          <div className="order-dialog__scroll">
            {(["cairo", "alexandria"] as const).map((city) => (
              <section key={city} className="order-dialog__city" aria-label={text[city]}>
                <p className="order-dialog__city-name">{text[city]}</p>
                <ul className="order-dialog__branches">
                  {branchesByCity(city).map((branch) => {
                    const selected = current?.branchId === branch.id;
                    return (
                      <li key={branch.id}>
                        <button
                          type="button"
                          className="order-dialog__branch"
                          aria-current={selected ? "true" : undefined}
                          onClick={() => onDone({ type: "pickup", branchId: branch.id })}
                        >
                          <span>{branch.name[language]}</span>
                          {selected ? <CheckIcon /> : <ChevronIcon />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        ) : null}

        {view === "delivery" ? (
          <form className="order-dialog__form" onSubmit={submitAddress}>
            <label className="order-dialog__label" htmlFor="order-dialog-address">
              {text.addressLabel}
            </label>
            <AddressPicker
              language={language}
              value={address}
              location={addressLocation}
              onChange={(value, location) => { setAddress(value); setAddressLocation(location); }}
            />
            <p className="order-dialog__note">{text.preparedAt}</p>
            <button type="submit" disabled={!address.trim()} className="pill pill--accent order-dialog__submit">
              {text.confirmAddress}
            </button>
          </form>
        ) : null}
            </motion.div>
          </AnimatePresence>
        </AutoHeight>

        <button type="button" className="order-dialog__close" onClick={() => dialogRef.current?.close()}>
          {text.close}
        </button>
      </div>
    </dialog>
  );
}
