"use client";

import { useEffect } from "react";

import type { WebLanguage } from "@/lib/language";
import { readOrderSession, writeOrderSession } from "@/lib/order-session";

import { HomeHero } from "./home-hero";

type OrderFlowProps = {
  language: WebLanguage;
};

/**
 * The home page. Choosing Delivery/Pickup, the branch and the address all happen in
 * the shared order dialog (see CartSheetProvider), so this only renders the hero.
 */
export function OrderFlow({ language }: OrderFlowProps) {
  // Sessions saved by the old full-page branch/address steps still say "pickup" or
  // "delivery"; settle them back on the home step, keeping the chosen place.
  useEffect(() => {
    const session = readOrderSession();
    if (session.step !== "home") {
      writeOrderSession({ ...session, step: "home", orderType: session.orderType });
    }
  }, []);

  return (
    <div className="order-flow">
      <HomeHero language={language} />
    </div>
  );
}
