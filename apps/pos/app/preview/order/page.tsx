"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Bike, ChevronUp, Lock, MessageSquareText, Minus, Plus, Search, ShoppingBag, Smartphone, Star, Trash2, TriangleAlert, UserRound, UtensilsCrossed, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  EmptyState,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  notify,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@maharaja/ui";
import { can } from "@/lib/auth";
import { menuApi, type Channel, type DeliveryZone, type MenuCategory, type MenuItem, type MenuPrice, type MenuSize, type SalesSettings } from "@/lib/menu-api";
import { orderApi, orderTotals, priceFor, type Customer, type OrderLine } from "@/lib/order-api";
import { diningApi, type Check, type DiningTable } from "@/lib/dining-api";
import { readSoldOut } from "@/lib/sold-out";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";
import { APPS, useLabel } from "../menu/_parts";
import { ORDER as KITCHEN_DEMO_ORDER, stationKey } from "../kitchen/_parts";

/* ------------------------------------------------------------------ */
/* POS-E3 order screen (POS-3.1 to POS-3.6). Menu, prices, zones,      */
/* settings, orders and customers all come from the real branch API.  */
/* ------------------------------------------------------------------ */

const PRIMARY_CHANNELS: { id: Exclude<Channel, "App">; icon: React.ElementType }[] = [
  { id: "DineIn", icon: UtensilsCrossed },
  { id: "Takeaway", icon: ShoppingBag },
  { id: "Delivery", icon: Bike },
];
const CHANNELS: Channel[] = ["DineIn", "Takeaway", "Delivery", "App"];
const channelKey = (c: Channel) => `menu.channel.${c[0].toLowerCase()}${c.slice(1)}`;
const NO_SETTINGS = { serviceChargePercent: 0, roundingStep: 0 };

type Menu = {
  categories: MenuCategory[];
  items: MenuItem[];
  prices: MenuPrice[];
  zones: DeliveryZone[];
  settings: Pick<SalesSettings, "serviceChargePercent" | "roundingStep">;
};

/** Everything the screen sells from. The API prices one item at a time, so this asks once per active item. */
async function loadMenu(): Promise<Menu> {
  const [categories, items, zones, settings] = await Promise.all([
    menuApi.listCategories(),
    menuApi.listItems(),
    menuApi.listZones(),
    // until the branch saves its settings it has no service charge and no rounding
    menuApi.getSettings().catch(() => NO_SETTINGS),
  ]);
  const active = items.filter((i) => i.isActive);
  const prices = (await Promise.all(active.map((i) => menuApi.listPrices(i.id)))).flat();
  return {
    categories: categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    items: active,
    prices,
    zones: zones.filter((z) => z.isActive),
    settings: settings ?? NO_SETTINGS,
  };
}

/** Links use either spelling (`takeaway`, `Takeaway`); unknown values start on dine-in. */
const channelFrom = (v: string | null): Channel => CHANNELS.find((c) => c.toLowerCase() === v?.toLowerCase()) ?? "DineIn";
const lineKey = (l: Pick<OrderLine, "itemId" | "sizeId" | "note">) => `${l.itemId}|${l.sizeId}|${l.note ?? ""}`;
const FAVOURITES_KEY = "maharaja_pos_favourites";
const FAVOURITES = "favourites";
/** The app's own order numbers: a sample per app. A number is letters, digits and dashes, 4 to 20 long. */
const APP_REF_EXAMPLE: Record<string, string> = { TALABAT: "TLB-58213" };
const isAppRef = (v: string) => /^[A-Z0-9-]{4,20}$/.test(v);
const QUICK_NOTES = ["order.noteQuick.noOnion", "order.noteQuick.extraSpicy", "order.noteQuick.lightSugar"];
const digitsOf = (phone: string) => phone.replace(/\D/g, "");
/** Egyptian numbers: a +20 / 0020 / 20 prefix becomes the leading 0, so "+20 100 123 4567" is 01001234567. */
function localPhone(raw: string) {
  const d = digitsOf(raw);
  if (d.startsWith("0020")) return `0${d.slice(4)}`;
  if (d.startsWith("20") && d.length > 10) return `0${d.slice(2)}`;
  return d;
}
/** A mobile is 01 plus 9 digits (11 in all); a landline is 0, its area code and the number (9 to 10 digits). */
const isValidPhone = (local: string) => /^01\d{9}$/.test(local) || /^0[2-9]\d{7,8}$/.test(local);

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${bold ? "text-base font-bold" : "text-sm"}`}>
      <span className={bold ? undefined : "text-muted-foreground"}>{label}</span>
      <span className={bold ? undefined : "font-medium"}>{value}</span>
    </div>
  );
}

function Field({ label, htmlFor, error, children }: { label: string; htmlFor: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** POS-3.4: finds a customer by phone in a popup and fills in their details. */
function CustomerSearch({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (open: boolean) => void; onPick: (c: Customer) => void }) {
  const { t } = usePosTranslation();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Customer[]>([]);
  const digits = digitsOf(query);
  // the branch API only searches 3 or more digits (POS-3.4); asking with fewer is a 400
  const searchable = digits.length >= 3;
  const complete = isValidPhone(localPhone(query));
  const matches = searchable ? found : [];

  useEffect(() => {
    if (!searchable) return;
    let live = true;
    orderApi.findCustomers(digits).then(
      (list) => live && setFound(list),
      () => live && setFound([]),
    );
    return () => {
      live = false;
    };
  }, [digits, searchable]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("order.search.title")}</DialogTitle>
          <DialogDescription>{t("order.search.desc")}</DialogDescription>
        </DialogHeader>
        <Input
          type="tel"
          inputMode="tel"
          dir="ltr"
          autoFocus
          autoComplete="off"
          aria-label={t("order.phone")}
          className={touch.comfortable}
          placeholder={t("order.phonePlaceholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {matches.length > 0 ? (
          <ul aria-label={t("order.matches")} className="divide-y rounded-lg border">
            {matches.map((c) => (
              <li key={c.phone}>
                <button
                  type="button"
                  onClick={() => onPick(c)}
                  className={`flex w-full items-center gap-3 px-3 text-start hover:bg-muted ${touch.comfortable}`}
                >
                  <UserRound className="size-4 text-muted-foreground" />
                  <span className="font-medium">{c.name}</span>
                  <span dir="ltr" className="ms-auto text-sm text-muted-foreground">
                    {c.phone}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : searchable ? (
          <p className="text-xs text-muted-foreground">{t(complete ? "order.noMatchFull" : "order.noMatch")}</p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t("common.close")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Changing the channel with items on the order (a mis-tap, or a guest who takes it away) keeps the items and
 * re-prices them for the new channel. Items that channel doesn't sell are listed and dropped.
 */
function SwitchDialog({
  target,
  lines,
  menu,
  fee,
  fromTotal,
  money,
  onApp,
  onConfirm,
  onClose,
}: {
  target: { channel: Channel; app: string } | null;
  lines: OrderLine[];
  menu: Menu;
  fee: number;
  fromTotal: number;
  money: (n: number) => string;
  onApp: (code: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = usePosTranslation();
  const label = useLabel();
  const next = target?.channel ?? "DineIn";
  const appCode = next === "App" ? target?.app || null : null;
  const needsApp = next === "App" && !appCode;
  const priced = lines.map((l) => {
    const item = menu.items.find((i) => i.id === l.itemId);
    return { line: l, item, price: item && !needsApp ? priceFor(menu.prices, item, l.sizeId, next, appCode) : null };
  });
  const kept = priced.filter((p) => p.price !== null).map((p) => ({ ...p.line, unitPrice: p.price as number }));
  const removed = needsApp ? [] : priced.filter((p) => p.price === null);
  const channelName = t(channelKey(next));
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("order.switch.title", { channel: channelName })}</DialogTitle>
          <DialogDescription>{t("order.switch.desc", { channel: channelName })}</DialogDescription>
        </DialogHeader>
        {next === "App" ? (
          <div role="radiogroup" aria-label={t("order.app")} className="grid grid-cols-2 gap-2">
            {APPS.map((a) => (
              <Button
                key={a.code}
                type="button"
                role="radio"
                aria-checked={target?.app === a.code}
                variant={target?.app === a.code ? "default" : "outline"}
                className={touch.control}
                onClick={() => onApp(a.code)}
              >
                {label(a)}
              </Button>
            ))}
          </div>
        ) : null}
        {needsApp ? <p className="text-sm text-muted-foreground">{t("order.pickAppFirst")}</p> : null}
        {removed.length > 0 ? (
          <div className="rounded-xl border border-warning/30 bg-warning/[0.06] p-3 text-sm">
            <p className="font-medium">{t("order.switch.removed", { channel: channelName })}</p>
            <p className="mt-1 text-muted-foreground">{removed.map((p) => (p.item ? label(p.item) : "")).join("، ")}</p>
          </div>
        ) : null}
        {!needsApp && kept.length === 0 ? <p className="text-sm font-medium text-destructive">{t("order.switch.none", { channel: channelName })}</p> : null}
        {!needsApp && kept.length > 0 ? (
          <p className="text-sm">
            {t("order.switch.total", { from: money(fromTotal), to: money(orderTotals(kept, next, menu.settings, fee).total) })}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.control}>
              {t("common.cancel")}
            </Button>
          </DialogClose>
          <Button className={touch.control} disabled={needsApp || kept.length === 0} onClick={onConfirm}>
            {t("order.switch.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A note for the kitchen on one order line ("no onion"). Quick picks fill the box; the cashier can still type. */
function NoteDialog({ name, line, onSave, onClose }: { name: string; line: OrderLine | null; onSave: (note: string) => void; onClose: () => void }) {
  const { t } = usePosTranslation();
  const [text, setText] = useState(line?.note ?? "");
  return (
    <Dialog open={line !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(text);
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle>{t("order.noteTitle", { name })}</DialogTitle>
            <DialogDescription>{t("order.noteHint")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {QUICK_NOTES.map((key) => (
              <Button key={key} type="button" variant="outline" className={touch.control} onClick={() => setText((cur) => (cur.trim() ? `${cur.trim()}, ${t(key)}` : t(key)))}>
                {t(key)}
              </Button>
            ))}
          </div>
          <Input aria-label={t("order.noteField")} className={touch.comfortable} maxLength={80} placeholder={t("order.notePlaceholder")} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
          <DialogFooter>
            {line?.note ? (
              <Button type="button" variant="ghost" className={touch.control} onClick={() => onSave("")}>
                {t("order.noteRemove")}
              </Button>
            ) : null}
            <Button type="submit" className={touch.control}>
              {t("order.noteSave")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** POS-3.2: an item sold in more than one size asks which one, with each size's price. */
function SizePicker({
  item,
  sizes,
  money,
  onPick,
  onClose,
}: {
  item: MenuItem | null;
  sizes: { size: MenuSize; price: number }[];
  money: (n: number) => string;
  onPick: (size: MenuSize, price: number) => void;
  onClose: () => void;
}) {
  const { t } = usePosTranslation();
  const label = useLabel();
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? label(item) : ""}</DialogTitle>
          <DialogDescription>{t("order.pickSize")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          {sizes.map(({ size, price }) => (
            <Button key={size.id} variant="outline" onClick={() => onPick(size, price)}>
              {label(size)} · {money(price)}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * `check`: an open dine-in check (POS-5.1, `?order=`). Its items already went to the kitchen and are
 * shown apart; Send adds only the new items to it. A printed (locked) check takes no new items.
 */
function OrderScreen({ menu, check }: { menu: Menu; check?: Check | null }) {
  const { t, language } = usePosTranslation();
  const label = useLabel();
  const router = useRouter();
  const params = useSearchParams();
  const [channel, setChannel] = useState<Channel>(() => (check ? "DineIn" : channelFrom(params.get("channel"))));
  const [table, setTable] = useState(check?.table ?? params.get("table") ?? "");
  // dine-in without an open check: the free tables of the real floor
  const [freeTables, setFreeTables] = useState<DiningTable[]>();
  useEffect(() => {
    if (check || channel !== "DineIn") return;
    let live = true;
    diningApi.map().then(
      (map) => live && setFreeTables(map.tables.filter((x) => x.isActive && x.status === "Free" && map.sections.some((s) => s.id === x.sectionId && s.isActive))),
      () => live && setFreeTables([]),
    );
    return () => { live = false; };
  }, [check, channel]);
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState("");
  const [app, setApp] = useState("");
  const [appRef, setAppRef] = useState("");
  const [knownPhone, setKnownPhone] = useState("");
  const [searching, setSearching] = useState(false);
  const [sizing, setSizing] = useState<MenuItem | null>(null);
  const [noting, setNoting] = useState<OrderLine | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [viewingOrder, setViewingOrder] = useState(false);
  const [search, setSearch] = useState("");
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  // a channel (and app) the cashier asked for while the order already has items: waits for the confirm
  const [switching, setSwitching] = useState<{ channel: Channel; app: string } | null>(null);
  const [soldOut, setSoldOut] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  // illustrative only: this demo order/_parts data has no shared backend with the kitchen screens,
  // so this banner does not react to what actually happens on the Tickets print queue (POS-4.2).
  const [kitchenAlertDismissed, setKitchenAlertDismissed] = useState(false);

  /** "1 item", "2 items"; Arabic has its own forms for 1, 2, 3 to 10 and 11 and up. */
  const itemCountLabel = (count: number) => {
    const form = new Intl.PluralRules(language).select(count);
    return t(`order.itemCount.${form}`, { count });
  };
  // Arabic shows the Arabic currency sign ("810.77 ج.م.") with the same Latin digits as the rest of the POS
  const moneyFormat = useMemo(() => new Intl.NumberFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-EG", { style: "currency", currency: "EGP" }), [language]);
  const money = (n: number) => moneyFormat.format(n);
  const hasItems = lines.length > 0;
  const isDelivery = channel === "Delivery" || channel === "App";
  const needsCustomer = channel === "Takeaway" || channel === "Delivery";
  const zoneInfo = menu.zones.find((z) => z.id === zone);
  const appCode = channel === "App" ? app || null : null;
  // App prices depend on the app, so the app has to be picked before items
  const pricingReady = channel !== "App" || appCode !== null;

  /** The sizes of an item sold on this channel (and app), with their prices. */
  const sellable = (item: MenuItem) =>
    item.sizes
      .filter((s) => s.isActive)
      .map((size) => ({ size, price: priceFor(menu.prices, item, size.id, channel, appCode) }))
      .filter((s): s is { size: MenuSize; price: number } => s.price !== null);

  const categories = menu.categories.filter((c) => menu.items.some((i) => i.categoryId === c.id && sellable(i).length > 0));
  const [picked, setCategory] = useState("");
  const category = picked === FAVOURITES || categories.some((c) => c.id === picked) ? picked : (categories[0]?.id ?? "");
  const query = search.trim().toLowerCase();
  // a search looks through every category; otherwise the picked category (or the favourites) is shown
  const shown = menu.items.filter((i) => {
    if (sellable(i).length === 0) return false;
    if (query) return `${i.nameEn} ${i.nameAr}`.toLowerCase().includes(query);
    return category === FAVOURITES ? favs.has(i.id) : i.categoryId === category;
  });

  // items marked sold out can't be added; re-read when another tab (the kitchen) changes the list
  useEffect(() => {
    const sync = () => setSoldOut(readSoldOut());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // favourites are a per-device convenience, kept in the browser
  useEffect(() => {
    try {
      setFavs(new Set(JSON.parse(window.localStorage.getItem(FAVOURITES_KEY) ?? "[]") as string[]));
    } catch {
      setFavs(new Set());
    }
  }, []);
  function toggleFavourite(id: string) {
    setFavs((cur) => {
      const next = new Set(cur);
      if (!next.delete(id)) next.add(id);
      try {
        window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify([...next]));
      } catch {}
      return next;
    });
  }

  const totals = useMemo(
    () => orderTotals(lines, channel, menu.settings, zoneInfo?.fee ?? 0),
    [lines, channel, menu.settings, zoneInfo],
  );
  const rates = [...new Set(lines.map((l) => l.taxRatePercent))];

  const digits = localPhone(phone);
  const phoneValid = isValidPhone(digits);
  const known = phoneValid && knownPhone === digits;
  const isNewCustomer = phoneValid && !known;

  // a full phone number that matches a saved customer counts as a returning customer
  useEffect(() => {
    if (!isValidPhone(digits)) return;
    let live = true;
    // a failed lookup only means we can't tell it's a returning customer, so it is ignored
    orderApi.findCustomers(digits).then(
      (list) => {
        if (live && list.some((c) => c.phone === digits)) setKnownPhone(digits);
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, [digits]);

  // what Send is still waiting for, by field name; each one is also marked on its own field below
  const problems: string[] = [];
  if (channel === "DineIn" && !table) problems.push(t("order.table"));
  if (needsCustomer && (channel === "Delivery" ? !phoneValid : digits.length > 0 && !phoneValid)) problems.push(t("order.phone"));
  if (channel === "Delivery") {
    if (!name.trim()) problems.push(t("order.customerName"));
    if (!address.trim()) problems.push(t("order.address"));
    if (!zone) problems.push(t("order.zone"));
  }
  if (channel === "App") {
    if (!app) problems.push(t("order.app"));
    if (!isAppRef(appRef)) problems.push(t("order.appRef"));
  }
  const missing = lines.length === 0 ? t("order.missing.items") : problems.length > 0 ? t("order.missing.fields", { fields: problems.join(" · ") }) : null;
  // fields are marked once there are items, because that is when Send is blocked
  const showErrors = hasItems;
  const phoneError = digits ? (!phoneValid && (phoneTouched || showErrors) ? t("order.err.phoneBad") : undefined) : channel === "Delivery" && showErrors ? t("order.err.phoneEmpty") : undefined;
  const tableError = showErrors && channel === "DineIn" && !table ? t("order.missing.table") : undefined;
  const nameError = showErrors && channel === "Delivery" && !name.trim() ? t("order.err.name") : undefined;
  const addressError = showErrors && channel === "Delivery" && !address.trim() ? t("order.err.address") : undefined;
  const zoneError = showErrors && channel === "Delivery" && !zone ? t("order.err.zone") : undefined;
  const appError = showErrors && channel === "App" && !app ? t("order.err.app") : undefined;
  const appRefError =
    channel === "App" && appRef && !isAppRef(appRef) ? t("order.err.appRefBad") : showErrors && channel === "App" && !appRef ? t("order.err.appRef") : undefined;

  const itemOf = (id: string) => menu.items.find((i) => i.id === id);
  const lineName = (l: OrderLine) => {
    const item = itemOf(l.itemId);
    if (!item) return "";
    const size = item.sizes.find((s) => s.id === l.sizeId);
    return item.sizes.filter((s) => s.isActive).length > 1 && size ? `${label(item)} · ${label(size)}` : label(item);
  };
  const qtyOf = (itemId: string) => lines.filter((l) => l.itemId === itemId).reduce((s, l) => s + l.qty, 0);

  const change = (target: Pick<OrderLine, "itemId" | "sizeId" | "note">, delta: number, unitPrice = 0, taxRatePercent = 0) =>
    setLines((all) => {
      const key = lineKey(target);
      const found = all.find((l) => lineKey(l) === key);
      if (!found) return delta > 0 ? [...all, { ...target, qty: delta, unitPrice, taxRatePercent }] : all;
      return all.map((l) => (lineKey(l) === key ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0);
    });

  /** Wipes the order after the confirm, and offers Undo for a few seconds in case it was still a slip. */
  function clearOrder() {
    const removed = lines;
    setLines([]);
    setConfirmingClear(false);
    notify.info(t("order.cleared"), { action: { label: t("order.undo"), onClick: () => setLines(removed) } });
  }

  function requestChannel(next: Channel) {
    if (next === channel) return;
    if (!hasItems) setChannel(next);
    else setSwitching({ channel: next, app });
  }

  /** Keep the items, price them for the new channel (and app), and drop any that aren't sold there. */
  function confirmSwitch() {
    if (!switching) return;
    const next = switching.channel;
    const nextApp = next === "App" ? switching.app : null;
    setLines((all) =>
      all.flatMap((l) => {
        const item = itemOf(l.itemId);
        const price = item ? priceFor(menu.prices, item, l.sizeId, next, nextApp) : null;
        return price === null ? [] : [{ ...l, unitPrice: price }];
      }),
    );
    if (next === "App") setApp(switching.app);
    setChannel(next);
    setSwitching(null);
  }

  function saveNote(target: OrderLine, raw: string) {
    const note = raw.trim() || undefined;
    const from = lineKey(target);
    setLines((all) => {
      const merged: OrderLine[] = [];
      for (const l of all.map((x) => (lineKey(x) === from ? { ...x, note } : x))) {
        // two lines with the same item, size and note become one line
        const same = merged.find((m) => lineKey(m) === lineKey(l));
        if (same) same.qty += l.qty;
        else merged.push({ ...l });
      }
      return merged;
    });
    setNoting(null);
  }

  /** One less of this item: from its most recent line, when it is on the order more than once. */
  function lessOf(item: MenuItem) {
    const last = [...lines].reverse().find((l) => l.itemId === item.id);
    if (last) change(last, -1);
  }

  function tapItem(item: MenuItem) {
    if (soldOut.has(item.id)) return;
    const sizes = sellable(item);
    if (sizes.length === 1) change({ itemId: item.id, sizeId: sizes[0].size.id }, 1, sizes[0].price, item.taxRatePercent);
    else setSizing(item);
  }

  function pickCustomer(c: Customer) {
    setPhone(c.phone);
    setName(c.name);
    setAddress(c.address);
    if (menu.zones.some((z) => z.id === c.zoneId)) setZone(c.zoneId);
    setSearching(false);
  }

  async function send() {
    setSending(true);
    if (check) {
      const added = await attempt(() => diningApi.addLines(check.id, lines.map((l) => ({ itemId: l.itemId, sizeId: l.sizeId, quantity: l.qty, note: l.note }))));
      setSending(false);
      if (!added.ok) return;
      notify.success(t("order.addedToCheck", { number: added.value.number }));
      router.push("/preview/tables");
      return;
    }
    const result = await attempt(() =>
      orderApi.send(
        {
          channel,
          table: channel === "DineIn" ? table : undefined,
          appCode: appCode ?? undefined,
          appRef: channel === "App" ? appRef : undefined,
          customer: needsCustomer && phoneValid ? { phone: digits, name: name.trim(), address: address.trim(), zoneId: zone } : undefined,
          zoneId: channel === "Delivery" ? zone : undefined,
          lines,
        },
        totals.total,
      ),
    );
    setSending(false);
    if (!result.ok) return;
    notify.success(t(result.value.queued ? "order.queued" : "order.sent", { number: result.value.number }));
    if (!result.value.queued) router.push(channel === "DineIn" ? "/preview/tables" : "/preview/check-payment");
  }

  // the order's lines: in the order card on wide screens, and in the sheet the bottom bar opens on narrow ones
  const linesList = (
    <>
      {check && check.lines.length ? (
        <div className="mb-3 space-y-1.5" data-testid="sent-lines">
          <p className="text-xs font-semibold text-muted-foreground">{t("order.sentItems")}</p>
          <ul className="space-y-1">
            {check.lines.map((l) => (
              <li key={l.id} className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1 text-sm text-muted-foreground">
                <span dir="ltr" className="font-semibold">{l.quantity}×</span>
                <span className="min-w-0 flex-1 truncate">{language === "ar" ? l.itemNameAr : l.itemNameEn}</span>
                <Badge variant="secondary">{t("order.sentBadge")}</Badge>
              </li>
            ))}
          </ul>
          <p className="pt-2 text-xs font-semibold text-foreground">{t("order.newItems")}</p>
        </div>
      ) : null}
      {lines.length === 0 ? (
      <p className="py-6 text-center text-sm text-muted-foreground">{t("order.noItems")}</p>
    ) : (
      <ul className="space-y-2">
        {lines.map((l) => {
          const n = lineName(l);
          return (
            <li key={lineKey(l)} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{n}</p>
                <p className="text-xs text-muted-foreground">{money(l.unitPrice * l.qty)}</p>
                {l.note ? <p className="truncate text-xs italic text-primary">{l.note}</p> : null}
              </div>
              <Button
                size="icon"
                variant={l.note ? "secondary" : "outline"}
                aria-label={t(l.note ? "order.noteEdit" : "order.noteAdd", { name: n })}
                onClick={() => setNoting(l)}
              >
                <MessageSquareText />
              </Button>
              <Button
                size="icon"
                variant="outline"
                aria-label={l.qty === 1 ? t("order.remove", { name: n }) : t("order.less", { name: n })}
                onClick={() => change(l, -1)}
              >
                {l.qty === 1 ? <Trash2 /> : <Minus />}
              </Button>
              <span className="w-6 text-center text-sm font-semibold">{l.qty}</span>
              <Button size="icon" variant="outline" aria-label={t("order.more", { name: n })} onClick={() => change(l, 1)}>
                <Plus />
              </Button>
            </li>
          );
        })}
      </ul>
    )}
    </>
  );

  const sendButton = (
    <Button className="w-full" disabled={!!missing} loading={sending} onClick={send}>
      {t("order.send")}
    </Button>
  );

  return (
    <>
      {!kitchenAlertDismissed ? (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-warning/15 bg-warning/[0.05] p-3 text-sm">
          <div className="flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 text-warning-foreground" />
            <div>
              <p className="font-semibold text-warning-foreground">{t("order.kitchenAlert.title")}</p>
              <p className="text-muted-foreground">
                {t("order.kitchenAlert.desc", {
                  number: KITCHEN_DEMO_ORDER.number,
                  table: KITCHEN_DEMO_ORDER.table,
                  station: t(stationKey("Bar")),
                })}
              </p>
              <a href="/preview/kitchen/tickets" className="font-medium text-primary underline-offset-4 hover:underline">
                {t("order.kitchenAlert.link")}
              </a>
            </div>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label={t("common.close")} onClick={() => setKitchenAlertDismissed(true)}>
            <X />
          </Button>
        </div>
      ) : null}
      {/* POS-3.1: big channel tabs. Changing the channel with items on the order asks first (see SwitchDialog). */}
      {check ? (
        <Link href="/preview/tables" className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline">
          {t("order.backToFloor")}
        </Link>
      ) : null}
      <div role="tablist" aria-label={t("order.channel")} className={`grid grid-cols-1 gap-2 sm:grid-cols-3 ${check ? "hidden" : ""}`}>
        {PRIMARY_CHANNELS.map(({ id, icon: Icon }) => {
          const active = id === "Delivery" ? isDelivery : channel === id;
          return (
            <button
              key={id}
              role="tab"
              aria-selected={active}
              onClick={() => requestChannel(id === "Delivery" && isDelivery ? channel : id)}
              className={`flex h-16 items-center justify-center gap-2 rounded-xl border text-base font-semibold transition-colors ${
                active ? "border-primary bg-primary text-primary-foreground" : "border-border/70 bg-card hover:border-primary"
              }`}
            >
              <Icon className="size-5" />
              {t(channelKey(id))}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 pb-28 lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-0">
        <div className="min-w-0 space-y-4">
          {/* Order details for the chosen channel */}
          <Card>
            <CardContent className="space-y-3 pt-6">
              {isDelivery && (
                <fieldset className="space-y-2">
                  <legend className="text-xs font-medium text-muted-foreground">{t("order.deliveryType")}</legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Button
                      type="button"
                      variant={channel === "Delivery" ? "default" : "outline"}
                      aria-pressed={channel === "Delivery"}
                      className={touch.comfortable}
                      onClick={() => requestChannel("Delivery")}
                    >
                      <Bike /> {t("order.deliveryRestaurant")}
                    </Button>
                    <Button
                      type="button"
                      variant={channel === "App" ? "default" : "outline"}
                      aria-pressed={channel === "App"}
                      className={touch.comfortable}
                      onClick={() => requestChannel("App")}
                    >
                      <Smartphone /> {t("order.deliveryApps")}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">{t("order.deliveryTypeNote")}</p>
                </fieldset>
              )}

              {channel === "DineIn" && check ? (
                <p className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2 text-sm">
                  <span className="font-semibold">{t("order.checkOnTable", { number: check.number, table: check.table ?? "" })}</span>
                  <span className="text-muted-foreground">{t("tables.check.waiter", { name: check.waiterName })}</span>
                </p>
              ) : channel === "DineIn" ? (
                <Field label={t("order.table")} htmlFor="order-table" error={tableError}>
                  <Select value={table} onValueChange={setTable}>
                    <SelectTrigger id="order-table" aria-invalid={!!tableError} className={`${touch.comfortable} data-[size=default]:h-12`}>
                      <SelectValue placeholder={t(freeTables && freeTables.length === 0 ? "order.noFreeTable" : "order.pickTable")} />
                    </SelectTrigger>
                    <SelectContent>
                      {(freeTables ?? []).map((tb) => (
                        <SelectItem key={tb.id} value={tb.number}>
                          <span className="flex items-center gap-2">
                            <span aria-hidden className="size-2 rounded-full bg-success" />
                            {t("tables.panel.title", { number: tb.number })}
                            <span className="text-xs text-muted-foreground">{t("tables.seats", { count: tb.seats })}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              ) : null}

              {/* POS-3.4: the phone number, with the customer search popup */}
              {needsCustomer && (
                <>
                  <Field label={t("order.phone")} htmlFor="order-phone" error={phoneError}>
                    <div className="flex gap-2">
                      <Input
                        id="order-phone"
                        aria-invalid={!!phoneError}
                        onBlur={() => setPhoneTouched(true)}
                        type="tel"
                        inputMode="tel"
                        dir="ltr"
                        autoComplete="off"
                        className={touch.comfortable}
                        placeholder={t("order.phonePlaceholder")}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                      <Button variant="outline" className="shrink-0" onClick={() => setSearching(true)}>
                        <Search /> {t("order.search.open")}
                      </Button>
                    </div>
                  </Field>
                  {known ? (
                    <Badge variant="success">{t("order.knownCustomer")}</Badge>
                  ) : isNewCustomer ? (
                    <Badge variant="info">{t("order.newCustomer")}</Badge>
                  ) : null}
                  <Field label={t("order.customerName")} htmlFor="order-name" error={nameError}>
                    <Input id="order-name" aria-invalid={!!nameError} className={touch.comfortable} value={name} onChange={(e) => setName(e.target.value)} />
                  </Field>
                </>
              )}

              {/* POS-3.5: zone picker next to the address */}
              {channel === "Delivery" && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
                    <Field label={t("order.address")} htmlFor="order-address" error={addressError}>
                      <Input
                        id="order-address"
                        aria-invalid={!!addressError}
                        className={touch.comfortable}
                        placeholder={t("delivery.addressPlaceholder")}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </Field>
                    <Field label={t("order.zone")} htmlFor="order-zone" error={zoneError}>
                      <Select value={zone} onValueChange={setZone}>
                        <SelectTrigger id="order-zone" aria-invalid={!!zoneError} className={`${touch.comfortable} data-[size=default]:h-12`}>
                          <SelectValue placeholder={t("order.pickZone")} />
                        </SelectTrigger>
                        <SelectContent>
                          {menu.zones.map((z) => (
                            <SelectItem key={z.id} value={z.id}>
                              {label(z)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  {zoneInfo ? (
                    <p className="text-xs text-muted-foreground">
                      {t("order.zoneInfo", { fee: money(zoneInfo.fee), minutes: zoneInfo.expectedDeliveryMinutes })}
                    </p>
                  ) : null}
                </>
              )}

              {/* POS-3.6: the app is part of the channel, and picks its own price list */}
              {channel === "App" && (
                <>
                  <div role="radiogroup" aria-label={t("order.app")} className="grid grid-cols-2 gap-2">
                    {APPS.map((a) => (
                      <Button
                        key={a.code}
                        role="radio"
                        aria-checked={app === a.code}
                        variant={app === a.code ? "default" : "outline"}
                        onClick={() => (hasItems && app !== a.code ? setSwitching({ channel: "App", app: a.code }) : setApp(a.code))}
                      >
                        {label(a)}
                      </Button>
                    ))}
                  </div>
                  {appError ? <p className="text-xs font-medium text-destructive">{appError}</p> : null}
                  <Field label={t("order.appRef")} htmlFor="order-app-ref" error={appRefError}>
                    <Input
                      id="order-app-ref"
                      aria-invalid={!!appRefError}
                      dir="ltr"
                      className={touch.comfortable}
                      placeholder={APP_REF_EXAMPLE[app] ?? t("order.appRefPlaceholder")}
                      value={appRef}
                      onChange={(e) => setAppRef(e.target.value.toUpperCase().replace(/\s/g, ""))}
                    />
                  </Field>
                  <p className="text-xs text-muted-foreground">{t("order.appNote")}</p>
                </>
              )}

              {channel === "Takeaway" && <p className="text-xs text-muted-foreground">{t("order.takeawayNote")}</p>}
            </CardContent>
          </Card>

          {/* POS-3.2: touch item grid by category */}
          {!pricingReady ? (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("order.pickAppFirst")}</p>
          ) : categories.length === 0 ? (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("order.noPrices")}</p>
          ) : (
            <>
              <Input
                type="search"
                aria-label={t("order.itemSearch")}
                placeholder={t("order.itemSearch")}
                className={touch.comfortable}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div role="tablist" aria-label={t("order.categories")} className="flex flex-wrap gap-2">
                <Button
                  role="tab"
                  aria-selected={!query && category === FAVOURITES}
                  variant={!query && category === FAVOURITES ? "default" : "outline"}
                  onClick={() => {
                    setSearch("");
                    setCategory(FAVOURITES);
                  }}
                >
                  <Star /> {t("order.favourites")}
                </Button>
                {categories.map((c) => (
                  <Button
                    key={c.id}
                    role="tab"
                    aria-selected={!query && category === c.id}
                    variant={!query && category === c.id ? "default" : "outline"}
                    onClick={() => {
                      setSearch("");
                      setCategory(c.id);
                    }}
                  >
                    {label(c)}
                  </Button>
                ))}
              </div>
              {shown.length === 0 ? (
                <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {query ? t("order.noResults", { query: search.trim() }) : t("order.favouritesEmpty")}
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {shown.map((i) => {
                  const sizes = sellable(i);
                  const from = Math.min(...sizes.map((s) => s.price));
                  const qty = qtyOf(i.id);
                  const out = soldOut.has(i.id);
                  const fav = favs.has(i.id);
                  const startPress = () => {
                    longPressed.current = false;
                    if (!qty || out) return;
                    pressTimer.current = setTimeout(() => {
                      longPressed.current = true;
                      lessOf(i);
                    }, 550);
                  };
                  const endPress = () => {
                    if (pressTimer.current) clearTimeout(pressTimer.current);
                    pressTimer.current = null;
                  };
                  return (
                    <div key={i.id} className="relative">
                      <button
                        type="button"
                        disabled={out}
                        onPointerDown={startPress}
                        onPointerUp={endPress}
                        onPointerLeave={endPress}
                        onPointerCancel={endPress}
                        onContextMenu={(e) => qty && e.preventDefault()}
                        onClick={() => {
                          // a long press already took one off; don't also add one when the finger lifts
                          if (longPressed.current) longPressed.current = false;
                          else tapItem(i);
                        }}
                        aria-label={out ? t("order.soldOutItem", { name: label(i) }) : t("order.addItem", { name: label(i) })}
                        className="flex min-h-24 w-full select-none flex-col justify-between rounded-xl border border-border/70 bg-card p-3 text-start shadow-xs transition-colors hover:border-primary active:bg-primary/[0.06] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-border/70"
                      >
                        <span className="pe-8 text-sm font-semibold">{label(i)}</span>
                        <span className="text-sm text-muted-foreground">
                          {sizes.length > 1 ? t("order.priceFrom", { price: money(from) }) : money(from)}
                        </span>
                      </button>
                      {out ? (
                        <Badge variant="destructive" className="absolute end-2 top-2">
                          {t("order.soldOut")}
                        </Badge>
                      ) : qty ? (
                        <button
                          type="button"
                          aria-label={t("order.less", { name: label(i) })}
                          onClick={() => lessOf(i)}
                          className="absolute end-0 top-0 flex size-11 items-center justify-center"
                        >
                          <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{qty}</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        aria-pressed={fav}
                        aria-label={t(fav ? "order.favRemove" : "order.favAdd", { name: label(i) })}
                        onClick={() => toggleFavourite(i.id)}
                        className="absolute bottom-0 end-0 flex size-11 items-center justify-center text-muted-foreground"
                      >
                        <Star className={`size-4 ${fav ? "fill-warning text-warning" : ""}`} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* POS-3.3: totals always visible (sticky on wide screens, bottom bar on narrow) */}
        <div className="min-w-0">
          <Card className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]">
            <CardHeader>
              <CardTitle>{channel === "DineIn" && table ? t("order.ticketTable", { id: table }) : t("order.ticket")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
              <div className="min-h-0 lg:flex-1 lg:overflow-y-auto lg:pe-1">
                {linesList}
              </div>
              <Separator />
              {check ? <Row label={t("order.onCheck")} value={money(check.total)} /> : null}
              <Row label={t("checkPayment.row.subtotal")} value={money(totals.subtotal)} />
              {channel === "DineIn" && (
                <Row label={t("order.service", { rate: menu.settings.serviceChargePercent })} value={money(totals.service)} />
              )}
              <Row label={rates.length === 1 ? t("order.vat", { rate: rates[0] }) : t("order.tax")} value={money(totals.tax)} />
              {channel === "Delivery" && <Row label={t("delivery.fee")} value={money(totals.delivery)} />}
              {totals.rounding !== 0 && <Row label={t("order.rounding")} value={money(totals.rounding)} />}
              <Separator />
              <Row label={t("checkPayment.row.total")} value={money(totals.total)} bold />
              {missing ? <p className="text-xs text-muted-foreground">{missing}</p> : null}
              <div className="hidden space-y-2 lg:block">
                {sendButton}
                <Button variant="ghost" className="w-full" disabled={!hasItems} onClick={() => setConfirmingClear(true)}>
                  {t("order.clear")}
                </Button>
              </div>
              {/* narrow screens: Send lives in the bottom bar, so Clear sits at the end of the order card */}
              <Button variant="ghost" className={`w-full lg:hidden ${touch.control}`} disabled={!hasItems} onClick={() => setConfirmingClear(true)}>
                {t("order.clear")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Narrow screens: the total and the send button stay pinned to the bottom; tapping the total opens the order's lines */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 p-3 backdrop-blur lg:hidden">
        {missing && hasItems ? <p className="mx-auto mb-2 max-w-7xl text-xs font-medium text-muted-foreground">{missing}</p> : null}
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <button
            type="button"
            disabled={!hasItems}
            aria-label={t("order.viewOrder")}
            onClick={() => setViewingOrder(true)}
            className="min-h-11 shrink-0 rounded-md text-start disabled:cursor-default"
          >
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              {itemCountLabel(lines.reduce((s, l) => s + l.qty, 0))}
              {hasItems ? <ChevronUp className="size-3.5" /> : null}
            </p>
            <p className="text-base font-bold">{money(totals.total)}</p>
          </button>
          <div className="flex-1">{sendButton}</div>
        </div>
      </div>

      <Sheet open={viewingOrder && hasItems} onOpenChange={setViewingOrder}>
        <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{channel === "DineIn" && table ? t("order.ticketTable", { id: table }) : t("order.ticket")}</SheetTitle>
            <SheetDescription className="sr-only">{t("order.viewOrder")}</SheetDescription>
          </SheetHeader>
          <div className="space-y-3 px-4 pb-4">
            {linesList}
            <Separator />
            <Row label={t("checkPayment.row.total")} value={money(totals.total)} bold />
          </div>
        </SheetContent>
      </Sheet>

      <CustomerSearch open={searching} onOpenChange={setSearching} onPick={pickCustomer} />
      <Dialog open={confirmingClear} onOpenChange={setConfirmingClear}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("order.clearTitle")}</DialogTitle>
            <DialogDescription>{t("order.clearDesc", { items: itemCountLabel(lines.reduce((n, l) => n + l.qty, 0)), total: money(totals.total) })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>
                {t("common.cancel")}
              </Button>
            </DialogClose>
            <Button variant="destructive" className={touch.control} onClick={clearOrder}>
              {t("order.clear")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <SwitchDialog
        target={switching}
        lines={lines}
        menu={menu}
        fee={zoneInfo?.fee ?? 0}
        fromTotal={totals.total}
        money={money}
        onApp={(code) => setSwitching((cur) => (cur ? { ...cur, app: code } : cur))}
        onConfirm={confirmSwitch}
        onClose={() => setSwitching(null)}
      />
      <NoteDialog
        key={noting ? lineKey(noting) : "none"}
        name={noting ? lineName(noting) : ""}
        line={noting}
        onSave={(note) => noting && saveNote(noting, note)}
        onClose={() => setNoting(null)}
      />
      <SizePicker
        item={sizing}
        sizes={sizing ? sellable(sizing) : []}
        money={money}
        onClose={() => setSizing(null)}
        onPick={(size, price) => {
          if (sizing) change({ itemId: sizing.id, sizeId: size.id }, 1, price, sizing.taxRatePercent);
          setSizing(null);
        }}
      />
    </>
  );
}

function OrderPage() {
  const { t } = usePosTranslation();
  const orderId = useSearchParams().get("order");
  const query = useBranchQuery(async () => ({ menu: await loadMenu(), check: orderId ? await diningApi.get(orderId) : null }));
  return (
    <AdminPage
      appName={t("nav.newOrder")}
      title={t("order.title")}
      subtitle={t("order.subtitle")}
      permission={can("order.create")}
      back={{ href: "/preview", label: t("common.backToNewOrder") }}
      width="max-w-7xl"
    >
      <QueryView query={query} emptyTitle={t("order.emptyTitle")} emptyDesc={t("order.emptyDesc")} emptyIcon={UtensilsCrossed} isEmpty={(d) => !d || d.menu.items.length === 0}>
        {({ menu, check }) =>
          check?.isLocked ? (
            // POS-5.5: a printed guest check takes no new items, for anyone
            <EmptyState
              icon={Lock}
              title={t("tables.lock.message")}
              description={t("order.lockedDesc", { number: check.number })}
              action={<Button asChild className={touch.comfortable}><Link href="/preview/tables">{t("order.backToFloor")}</Link></Button>}
            />
          ) : (
            <OrderScreen menu={menu} check={check} />
          )
        }
      </QueryView>
    </AdminPage>
  );
}

export default function OrderPreview() {
  return (
    <Suspense>
      <OrderPage />
    </Suspense>
  );
}
