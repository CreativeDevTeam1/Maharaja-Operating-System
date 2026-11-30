"use client";

import { useEffect, useRef } from "react";

import type { WebLanguage } from "@/lib/language";
import { isFlyingToCart, pop } from "@/lib/micro";

type CartFabProps = {
  language: WebLanguage;
  count: number;
  onOpen: (returnFocus: () => void) => void;
};

/** Floating cart button, pinned to the bottom end corner of the screen. */
export function CartFab({ language, count, onOpen }: CartFabProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const previousCount = useRef(count);

  // Pop the badge when something is added. If a dish photo is flying in, the flight
  // pops it on landing instead, so the two happen together.
  useEffect(() => {
    const grew = count > previousCount.current;
    previousCount.current = count;
    if (grew && !isFlyingToCart()) pop(badgeRef.current, 1.45);
  }, [count]);
  const label =
    language === "ar"
      ? `السلة${count ? `، ${count === 1 ? "منتج واحد" : count === 2 ? "منتجين" : `${count} منتجات`}` : ""}`
      : `Cart${count ? `, ${count} ${count === 1 ? "item" : "items"}` : ""}`;

  return (
    <button
      ref={buttonRef}
      type="button"
      className="cart-fab"
      aria-label={label}
      onClick={() => onOpen(() => buttonRef.current?.focus())}
    >
      <svg className="cart-fab__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 7.5h16l-1 13H5zM8.5 8V6a3.5 3.5 0 0 1 7 0v2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {count > 0 ? (
        <span ref={badgeRef} className="cart-fab__badge" lang="en" dir="ltr" aria-hidden="true">
          {count}
        </span>
      ) : null}
    </button>
  );
}
