"use client";

import { Bike, ChefHat, CupSoda, Receipt } from "lucide-react";
import { cn } from "@maharaja/ui/lib/utils";
import type { Channel, Station } from "@/lib/menu-api";
import { translateKey } from "@/lib/i18n";
import type { PrintedOrder } from "@/lib/printing-api";

/* ------------------------------------------------------------------ */
/* Shared demo data and the printed ticket for the E4 wireframes.      */
/* Four fixed stations per branch; each item prints at the station on  */
/* its item card (POS-2.1). No kitchen screens in V1. Demo data only.  */
/* ------------------------------------------------------------------ */

export type Text = { en: string; ar: string };

export const STATIONS: { id: Station; icon: React.ElementType }[] = [
  { id: "Cashier", icon: Receipt },
  { id: "Kitchen", icon: ChefHat },
  { id: "Bar", icon: CupSoda },
  { id: "Pickup", icon: Bike },
];
export const stationKey = (s: Station) => `menu.station.${s.toLowerCase()}`;
/** Dine-in, Takeaway, Delivery or App, as named on the order screen (POS-3.1). */
export const channelKey = (c: Channel) => `menu.channel.${c[0].toLowerCase()}${c.slice(1)}`;

export type Printer = { id: string; name: Text; address: string; online: boolean };

export const PRINTERS: Printer[] = [
  { id: "p1", name: { en: "Front counter", ar: "الكاونتر" }, address: "192.168.1.21", online: true },
  { id: "p2", name: { en: "Hot line", ar: "خط الطبخ" }, address: "192.168.1.22", online: true },
  { id: "p3", name: { en: "Bar printer", ar: "طابعة البار" }, address: "192.168.1.23", online: false },
  { id: "p4", name: { en: "Pickup window", ar: "شباك الاستلام" }, address: "192.168.1.24", online: true },
  { id: "p5", name: { en: "Spare printer", ar: "طابعة احتياطية" }, address: "192.168.1.25", online: true },
];

export const DEFAULT_SETUP: Record<Station, string> = { Cashier: "p1", Kitchen: "p2", Bar: "p3", Pickup: "p4" };

export type TicketLine = { qty: number; name: Text; size?: Text; note?: Text; station: Station };

/** What the ticket header needs: the order type, plus the table (dine-in) or the customer (takeaway, delivery, app). */
export type TicketOrder = { number: string; type: Channel; table?: string; waiter?: Text; customer?: Text; time: string };

/** The ticket header for a real order, stamped with the time its print job was created. */
export const ticketOrder = (order: PrintedOrder, createdAtUtc: string): TicketOrder => ({
  number: order.number,
  type: order.channel,
  table: order.table ?? undefined,
  customer: order.customer ? { en: order.customer.name, ar: order.customer.name } : undefined,
  time: new Date(createdAtUtc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
});

/** A mixed dine-in order: kitchen and bar items, two with notes. */
export const ORDER = {
  number: "1042",
  type: "DineIn" as Channel,
  table: "7",
  waiter: { en: "Ahmed Samir", ar: "أحمد سمير" },
  time: "13:42",
  lines: [
    { qty: 2, name: { en: "Chicken tikka", ar: "تكا فراخ" }, note: { en: "No onion", ar: "بدون بصل" }, station: "Kitchen" },
    { qty: 1, name: { en: "Butter chicken", ar: "زبدة فراخ" }, size: { en: "Large", ar: "كبير" }, station: "Kitchen" },
    { qty: 3, name: { en: "Garlic naan", ar: "خبز نان بالثوم" }, station: "Kitchen" },
    { qty: 2, name: { en: "Mango lassi", ar: "لاسي مانجو" }, note: { en: "Less sugar", ar: "سكر خفيف" }, station: "Bar" },
    { qty: 1, name: { en: "Coke", ar: "كوكاكولا" }, station: "Bar" },
  ] satisfies TicketLine[],
};

export const pick = (text: Text, language: string) => (language === "ar" ? text.ar : text.en);

/**
 * A kitchen ticket as it comes out of an 80 mm printer: black on white whatever the screen theme,
 * big order and table numbers, one line per item with the quantity first, notes set apart.
 */
export function Ticket({
  station,
  lines,
  language,
  order = ORDER,
  copy,
  notice,
  className,
}: {
  station: Station;
  lines: TicketLine[];
  /** The order the ticket belongs to; the dine-in demo order unless set. */
  order?: TicketOrder;
  /** The ticket's own language, so both can be checked side by side. */
  language: "ar" | "en";
  /** Set on a reprint: who reprinted it and when. */
  copy?: { by: Text; time: string; count: number };
  /** Set on a slip sent to the station when a line is cancelled or swapped after it was sent. */
  notice?: "cancel" | "change" | "waste";
  className?: string;
}) {
  const tl = (key: string, params?: Record<string, string | number>) => translateKey(language, key, params);
  return (
    <div
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
      aria-label={tl("kitchen.ticket.label", { station: tl(stationKey(station)) })}
      className={cn("w-72 shrink-0 rounded-md bg-white p-4 font-sans text-black shadow-md ring-1 ring-black/10", className)}
    >
      {copy ? (
        <div className="mb-3 rounded border-2 border-black py-1 text-center">
          <p className="text-xl font-black tracking-widest">{tl("kitchen.ticket.copy")}</p>
          <p className="text-xs font-semibold">
            {tl("kitchen.ticket.copyBy", { n: copy.count, name: pick(copy.by, language), time: copy.time })}
          </p>
        </div>
      ) : null}
      {notice ? (
        <div className="mb-3 rounded border-2 border-black py-1 text-center">
          <p className="text-xl font-black tracking-widest">{tl(notice === "change" ? "kitchen.ticket.changeNotice" : "kitchen.ticket.cancelNotice")}</p>
          <p className="text-xs font-semibold">{tl(`kitchen.ticket.${notice}Hint`)}</p>
        </div>
      ) : null}
      <p className="text-center text-sm font-bold uppercase">{tl(stationKey(station))}</p>
      {/* the order type prints in reverse (white on black) so the kitchen knows at a glance how to plate or pack it */}
      <p className="mt-2 rounded bg-black py-1 text-center text-lg font-black tracking-wide text-white uppercase">{tl(channelKey(order.type))}</p>
      <div className="mt-2 flex items-end justify-between border-y-2 border-dashed border-black py-2">
        <div>
          <p className="text-xs">{tl("kitchen.ticket.order")}</p>
          <p className="text-2xl leading-none font-black">#{order.number}</p>
        </div>
        {order.type === "DineIn" && order.table ? (
          <div className="text-end">
            <p className="text-xs">{tl("kitchen.ticket.table")}</p>
            <p className="text-2xl leading-none font-black">{order.table}</p>
          </div>
        ) : order.customer ? (
          <div className="text-end">
            <p className="text-xs">{tl("kitchen.ticket.customer")}</p>
            <p className="text-base leading-tight font-bold">{pick(order.customer, language)}</p>
          </div>
        ) : null}
      </div>
      <div className="mt-2 flex justify-between text-xs">
        {order.waiter ? (
          <span>
            {tl("kitchen.ticket.waiter")}: <span className="font-semibold">{pick(order.waiter, language)}</span>
          </span>
        ) : (
          <span />
        )}
        <span dir="ltr" className="font-semibold">
          {order.time}
        </span>
      </div>
      <ul className="mt-3 space-y-2.5">
        {lines.map((l, i) => (
          <li key={i}>
            <p className="flex gap-2 text-lg leading-snug font-bold">
              <span dir="ltr" className="min-w-8">
                {l.qty}×
              </span>
              <span>
                {pick(l.name, language)}
                {l.size ? <span className="font-semibold"> · {pick(l.size, language)}</span> : null}
              </span>
            </p>
            {l.note ? (
              <p className="ms-10 mt-0.5 inline-block rounded bg-black px-1.5 py-0.5 text-sm font-bold text-white">
                {tl("kitchen.ticket.note")}: {pick(l.note, language)}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t-2 border-dashed border-black pt-2 text-center text-xs">
        {tl("kitchen.ticket.items", { n: lines.reduce((s, l) => s + l.qty, 0) })}
      </p>
    </div>
  );
}
