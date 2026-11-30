"use client";

import { useEffect, useState } from "react";

import {
  ORDER_SESSION_UPDATED_EVENT,
  formatOrderEgp,
  orderLineCount,
  orderLineTotal,
  readOrderSession,
} from "@/lib/order-session";

export function useOrderTally() {
  const [count, setCount] = useState(0);
  const [totalLabel, setTotalLabel] = useState(formatOrderEgp(0));

  useEffect(() => {
    function refresh() {
      const { lines } = readOrderSession();
      setCount(orderLineCount(lines));
      setTotalLabel(formatOrderEgp(orderLineTotal(lines)));
    }

    refresh();
    window.addEventListener(ORDER_SESSION_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(ORDER_SESSION_UPDATED_EVENT, refresh);
  }, []);

  return { count, totalLabel };
}