"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useState } from "react";

import { BRANCHES } from "@/lib/branches";
import type { WebLanguage } from "@/lib/language";
import { MENU_DISHES, SPICE_OPTIONS, type SpiceOptionId } from "@/lib/menu-data";
import {
  formatOrderEgp,
  generateOrderNumber,
  orderLineTotal,
  readOrderSession,
  writeOrderSession,
  type OrderLine,
} from "@/lib/order-session";

import { PlaceStepHeader } from "./place-step-header";

const copy = {
  ar: {
    title: "تأكيد الطلب",
    name: "الاسم",
    mobile: "الموبايل",
    note: "ملاحظة",
    optional: "(اختياري)",
    payOnDelivery: "الدفع عند الاستلام",
    total: "الإجمالي",
    submit: "تأكيد الطلب",
    hotline: "الخط الساخن",
  },
  en: {
    title: "Confirm the order",
    name: "Name",
    mobile: "Mobile",
    note: "Note",
    optional: "(optional)",
    payOnDelivery: "Pay on delivery",
    total: "Total",
    submit: "Confirm the order",
    hotline: "Hotline",
  },
} as const;

function spiceLabel(spiceId: SpiceOptionId): string {
  return SPICE_OPTIONS.find((option) => option.id === spiceId)?.label ?? "";
}

function dishName(dishId: string): string {
  return MENU_DISHES.find((dish) => dish.id === dishId)?.name ?? dishId;
}

function placeSummary(
  language: WebLanguage,
  step: "home" | "pickup" | "delivery",
  branchId: string,
  addressDraft?: string,
): string {
  const branch = BRANCHES.find((entry) => entry.id === branchId);
  if (!branch) {
    return "";
  }

  if (step === "delivery") {
    const address = addressDraft ?? "";
    if (language === "ar") {
      return `توصيل إلى ${address} من فرع ${branch.name.ar}`;
    }
    return `Delivery to ${address} from the ${branch.name.en} branch`;
  }

  if (language === "ar") {
    return `استلام من فرع ${branch.name.ar}`;
  }
  return `Pickup from the ${branch.name.en} branch`;
}

type CheckoutScreenProps = {
  language: WebLanguage;
};

export function CheckoutScreen({ language }: CheckoutScreenProps) {
  const router = useRouter();
  const text = copy[language];
  const [ready, setReady] = useState(false);
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [placeMeta, setPlaceMeta] = useState("");
  const [grandTotal, setGrandTotal] = useState(formatOrderEgp(0));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    const session = readOrderSession();
    if (!session.branchId || !session.lines?.length) {
      router.replace("/");
      return;
    }

    setLines(session.lines);
    setPlaceMeta(placeSummary(language, session.orderType ?? session.step, session.branchId, session.addressDraft));
    setGrandTotal(formatOrderEgp(orderLineTotal(session.lines)));
    if (session.guest) {
      setName(session.guest.name);
      setPhone(session.guest.phone);
      setNote(session.guest.note ?? "");
    }
    setReady(true);
  }, [language, router]);

  const lineRows = useMemo(
    () =>
      lines.map((line) => {
        const key = line.spiceId ? `${line.dishId}:${line.spiceId}` : line.dishId;
        return (
          <div key={key} className="checkout-line">
            <div className="checkout-line__main">
              <span lang="en" dir="ltr">
                {dishName(line.dishId)}
              </span>
              {line.spiceId ? (
                <small lang="en" dir="ltr" className="checkout-line__spice">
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

  function goHome() {
    const session = readOrderSession();
    writeOrderSession({
      step: "home",
      branchId: session.branchId,
      addressDraft: session.addressDraft,
      lines: session.lines,
      guest: session.guest,
    });
    router.push("/");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const nameInput = form.elements.namedItem("name");
    const phoneInput = form.elements.namedItem("phone");
    if (nameInput instanceof HTMLInputElement) {
      nameInput.value = name.trim();
    }
    if (phoneInput instanceof HTMLInputElement) {
      phoneInput.value = phone.trim();
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName || !trimmedPhone) {
      return;
    }

    const trimmedNote = note.trim();
    const session = readOrderSession();
    const orderNumber = session.orderNumber ?? generateOrderNumber();
    writeOrderSession({
      step: session.step,
      branchId: session.branchId,
      addressDraft: session.addressDraft,
      lines: session.lines,
      guest: {
        name: trimmedName,
        phone: trimmedPhone,
        ...(trimmedNote ? { note: trimmedNote } : {}),
      },
      orderNumber,
    });
    router.push("/confirmation");
  }

  if (!ready) {
    return null;
  }

  return (
    <div className="checkout-page">
      <PlaceStepHeader
        language={language}
        onLogoClick={goHome}
      />
      <main className="checkout-page__main">
        <h1 className="checkout-page__title">{text.title}</h1>
        <div className="checkout-lines">{lineRows}</div>
        <form className="checkout-form" onSubmit={handleSubmit}>
          <label className="checkout-field">
            {text.name}
            <input
              name="name"
              autoComplete="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="checkout-field">
            {text.mobile}
            <input
              name="phone"
              type="tel"
              dir="ltr"
              autoComplete="tel"
              inputMode="tel"
              pattern={String.raw`(?=.*\p{Nd})[\p{Nd}\s\+\(\)\-.]+`}
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <p className="checkout-place-meta">{placeMeta}</p>
          <label className="checkout-field">
            {text.note}{" "}
            <small className="checkout-field__optional">{text.optional}</small>
            <textarea
              name="note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <div className="checkout-pay-group">
            <span className="checkout-pay">{text.payOnDelivery}</span>
          </div>
          <div className="checkout-total">
            <span>{text.total}</span>
            <span lang="en" dir="ltr">
              {grandTotal}
            </span>
          </div>
          <button type="submit" className="checkout-submit">
            {text.submit}
          </button>
        </form>
        <p className="checkout-hotline">
          {text.hotline}{" "}
          <a href="tel:16396">
            <span lang="en" dir="ltr">
              16396
            </span>
          </a>
        </p>
      </main>
    </div>
  );
}