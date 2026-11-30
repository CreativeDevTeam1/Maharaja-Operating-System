"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { useOrderTally } from "@/hooks/use-order-tally";
import type { WebLanguage } from "@/lib/language";
import { MENU_DISHES, SPICE_OPTIONS, type SpiceOptionId } from "@/lib/menu-data";
import {
  clearOrderSession,
  formatOrderEgp,
  orderLineTotal,
  readOrderSession,
  type OrderLine,
} from "@/lib/order-session";

import { PlaceStepHeader } from "./place-step-header";

const copy = {
  ar: {
    title: "تم استلام الطلب",
    orderNumber: "رقم الطلب",
    total: "الإجمالي",
    hotline: "الخط الساخن",
    newOrder: "ابدأ طلبًا جديدًا",
  },
  en: {
    title: "Order received",
    orderNumber: "Order number",
    total: "Total",
    hotline: "Hotline",
    newOrder: "Start a new order",
  },
} as const;

function spiceLabel(spiceId: SpiceOptionId): string {
  return SPICE_OPTIONS.find((option) => option.id === spiceId)?.label ?? "";
}

function dishName(dishId: string): string {
  return MENU_DISHES.find((dish) => dish.id === dishId)?.name ?? dishId;
}

type ConfirmationScreenProps = {
  language: WebLanguage;
};

export function ConfirmationScreen({ language }: ConfirmationScreenProps) {
  const router = useRouter();
  const text = copy[language];
  const [ready, setReady] = useState(false);
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [orderNumber, setOrderNumber] = useState("");
  const [grandTotal, setGrandTotal] = useState(formatOrderEgp(0));

  useEffect(() => {
    const session = readOrderSession();
    if (!session.orderNumber || !session.lines?.length) {
      router.replace("/");
      return;
    }

    setLines(session.lines);
    setOrderNumber(session.orderNumber);
    setGrandTotal(formatOrderEgp(orderLineTotal(session.lines)));
    setReady(true);
  }, [router]);

  const lineRows = useMemo(
    () =>
      lines.map((line) => {
        const key = line.spiceId ? `${line.dishId}:${line.spiceId}` : line.dishId;
        return (
          <div key={key} className="confirmation-line">
            <div className="confirmation-line__main">
              <span lang="en" dir="ltr">
                {dishName(line.dishId)}
              </span>
              {line.spiceId ? (
                <small lang="en" dir="ltr" className="confirmation-line__spice">
                  {spiceLabel(line.spiceId)}
                </small>
              ) : null}
            </div>
            <span lang="en" dir="ltr">
              {line.quantity}
            </span>
            <span lang="en" dir="ltr">
              {formatOrderEgp(line.unitPrice * line.quantity)}
            </span>
          </div>
        );
      }),
    [lines],
  );

  function startNewOrder() {
    clearOrderSession();
    router.push("/");
  }

  if (!ready) {
    return null;
  }

  return (
    <div className="confirmation-page">
      <PlaceStepHeader
        language={language}
        onLogoClick={startNewOrder}
      />
      <main className="confirmation-page__main">
        <h1 className="confirmation-page__title">{text.title}</h1>
        <p className="confirmation-reference">
          {text.orderNumber}{" "}
          <span lang="en" dir="ltr">
            {orderNumber}
          </span>
        </p>
        <div className="confirmation-lines">{lineRows}</div>
        <div className="confirmation-total">
          <span>{text.total}</span>
          <span lang="en" dir="ltr">
            {grandTotal}
          </span>
        </div>
        <div className="confirmation-hotline-group">
          <p className="confirmation-hotline">
            {text.hotline}{" "}
            <a href="tel:16396">
              <span lang="en" dir="ltr">
                16396
              </span>
            </a>
          </p>
        </div>
        <button type="button" className="confirmation-new-order" onClick={startNewOrder}>
          {text.newOrder}
        </button>
      </main>
    </div>
  );
}