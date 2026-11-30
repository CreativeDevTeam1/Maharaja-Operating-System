"use client";

import { MotionConfig } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { CartFab } from "@/components/cart-mark-button";
import { CartSheet } from "@/components/cart-sheet";
import { OrderTypeDialog, type OrderDialogStart, type OrderPlace } from "@/components/order-type-dialog";
import type { WebLanguage } from "@/lib/language";
import { installPressFeedback } from "@/lib/micro";
import {
  ORDER_SESSION_UPDATED_EVENT,
  type OrderLine,
  orderLineCount,
  readOrderSession,
  writeOrderSession,
} from "@/lib/order-session";

type CartSheetContextValue = {
  openCart: (returnFocus: () => void) => void;
  isOpen: boolean;
  /**
   * Opens the order dialog: Delivery or Pickup, then the address or branch, all in
   * one modal. Pass "delivery" or "pickup" to skip straight to that step.
   */
  askOrderType: (start?: OrderDialogStart) => void;
};

const CartSheetContext = createContext<CartSheetContextValue | null>(null);

export function useCartSheet(): CartSheetContextValue {
  const value = useContext(CartSheetContext);
  if (!value) {
    throw new Error("useCartSheet must be used within CartSheetProvider");
  }
  return value;
}

type CartSheetProviderProps = {
  language: WebLanguage;
  children: ReactNode;
};

export function CartSheetProvider({ language, children }: CartSheetProviderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const returnFocusRef = useRef<(() => void) | null>(null);
  const [lines, setLines] = useState<OrderLine[]>([]);

  const refreshLines = useCallback(() => {
    setLines(readOrderSession().lines ?? []);
  }, []);

  useEffect(() => {
    refreshLines();
    window.addEventListener(ORDER_SESSION_UPDATED_EVENT, refreshLines);
    return () => window.removeEventListener(ORDER_SESSION_UPDATED_EVENT, refreshLines);
  }, [refreshLines]);

  // Tap feedback for buttons across the whole site (see lib/micro.ts).
  useEffect(() => installPressFeedback(), []);

  useEffect(() => {
    if (pathname === "/checkout") {
      setIsOpen(false);
    }
  }, [pathname]);

  const openCart = useCallback((returnFocus: () => void) => {
    returnFocusRef.current = returnFocus;
    refreshLines();
    setIsOpen(true);
  }, [refreshLines]);

  const closeCart = useCallback(() => {
    setIsOpen(false);
  }, []);

  useLayoutEffect(() => {
    if (isOpen) return;
    const returnFocus = returnFocusRef.current;
    returnFocusRef.current = null;
    returnFocus?.();
  }, [isOpen]);

  const [dialog, setDialog] = useState<{ open: boolean; start: OrderDialogStart }>({ open: false, start: "choose" });
  const [dialogCurrent, setDialogCurrent] = useState<{ branchId?: string; address?: string; addressLocation?: OrderPlace["addressLocation"] }>({});
  // Set when Checkout asked for the place first, so the flow carries on to checkout.
  const checkoutAfterPlace = useRef(false);

  const askOrderType = useCallback((start: OrderDialogStart = "choose") => {
    const session = readOrderSession();
    setDialogCurrent({ branchId: session.branchId, address: session.addressDraft, addressLocation: session.addressLocation });
    setDialog({ open: true, start });
  }, []);

  const closeTypeDialog = useCallback(() => {
    checkoutAfterPlace.current = false;
    setDialog((value) => ({ ...value, open: false }));
  }, []);

  const finishOrderType = useCallback(
    (place: OrderPlace) => {
      writeOrderSession({
        step: "home",
        orderType: place.type,
        branchId: place.branchId,
        addressDraft: place.type === "delivery" ? place.address : readOrderSession().addressDraft,
        addressLocation: place.type === "delivery" ? place.addressLocation : readOrderSession().addressLocation,
      });
      const goCheckout = checkoutAfterPlace.current;
      checkoutAfterPlace.current = false;
      setDialog((value) => ({ ...value, open: false }));
      // Stay where the guest is. On the home page, bring the menu up so they can add dishes.
      if (goCheckout) {
        router.push("/checkout");
      } else if (pathname === "/") {
        document.getElementById("menu")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [pathname, router],
  );

  const goToCheckout = useCallback(() => {
    returnFocusRef.current = null;
    setIsOpen(false);
    // No branch yet: ask how they want the order, then carry on to checkout.
    if (!readOrderSession().branchId) {
      askOrderType();
      checkoutAfterPlace.current = true;
      return;
    }
    router.push("/checkout");
  }, [router, askOrderType]);

  const contextValue = useMemo(
    () => ({
      openCart,
      isOpen,
      askOrderType,
    }),
    [openCart, isOpen, askOrderType],
  );

  return (
    <MotionConfig reducedMotion="user">
    <CartSheetContext.Provider value={contextValue}>
      <div className="app-shell" inert={isOpen ? true : undefined}>
        {children}
        {/* Checkout and confirmation already show the order, so no cart button there. */}
        {pathname !== "/checkout" && pathname !== "/confirmation" ? (
          <CartFab language={language} count={orderLineCount(lines)} onOpen={openCart} />
        ) : null}
      </div>
      {isOpen ? (
        <CartSheet
          language={language}
          lines={lines}
          onClose={closeCart}
          onPlaceOrder={goToCheckout}
        />
      ) : null}
      <OrderTypeDialog
        language={language}
        open={dialog.open}
        start={dialog.start}
        current={dialogCurrent}
        onDone={finishOrderType}
        onClose={closeTypeDialog}
      />
    </CartSheetContext.Provider>
    </MotionConfig>
  );
}
