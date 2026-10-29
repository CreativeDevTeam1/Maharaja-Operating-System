"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bike, Lock, Minus, Plus, ShoppingBag, Smartphone, Trash2, UserRound, UtensilsCrossed } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
} from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";

/* ponytail: sample data, the clickable prototype for POS-E3 (SCRUM-27). Orders have no API yet (SCRUM-29). */

type Channel = "dineIn" | "takeaway" | "delivery" | "app";
type Text = { en: string; ar: string };

const CHANNELS: { id: Channel; icon: React.ElementType }[] = [
  { id: "dineIn", icon: UtensilsCrossed },
  { id: "takeaway", icon: ShoppingBag },
  { id: "delivery", icon: Bike },
  { id: "app", icon: Smartphone },
];

const CATEGORIES: { id: string; name: Text }[] = [
  { id: "grills", name: { en: "Grills", ar: "مشويات" } },
  { id: "curries", name: { en: "Curries", ar: "كاري" } },
  { id: "rice", name: { en: "Rice", ar: "أرز" } },
  { id: "breads", name: { en: "Breads", ar: "خبز" } },
  { id: "drinks", name: { en: "Drinks", ar: "مشروبات" } },
];

const ITEMS: { id: string; category: string; name: Text; price: number }[] = [
  { id: "tikka", category: "grills", name: { en: "Chicken Tikka", ar: "تكا دجاج" }, price: 185 },
  { id: "seekh", category: "grills", name: { en: "Seekh Kebab", ar: "سيخ كباب" }, price: 210 },
  { id: "tandoori", category: "grills", name: { en: "Tandoori Chicken", ar: "دجاج تندوري" }, price: 240 },
  { id: "paneer-tikka", category: "grills", name: { en: "Paneer Tikka", ar: "تكا بانير" }, price: 160 },
  { id: "butter", category: "curries", name: { en: "Butter Chicken", ar: "دجاج بالزبدة" }, price: 220 },
  { id: "korma", category: "curries", name: { en: "Lamb Korma", ar: "كورما لحم" }, price: 265 },
  { id: "dal", category: "curries", name: { en: "Dal Makhani", ar: "دال مخني" }, price: 120 },
  { id: "palak", category: "curries", name: { en: "Palak Paneer", ar: "بالاك بانير" }, price: 150 },
  { id: "biryani", category: "rice", name: { en: "Chicken Biryani", ar: "برياني دجاج" }, price: 195 },
  { id: "jeera", category: "rice", name: { en: "Jeera Rice", ar: "أرز بالكمون" }, price: 60 },
  { id: "naan", category: "breads", name: { en: "Garlic Naan", ar: "نان بالثوم" }, price: 25 },
  { id: "roti", category: "breads", name: { en: "Tandoori Roti", ar: "روتي تندوري" }, price: 15 },
  { id: "lassi", category: "drinks", name: { en: "Mango Lassi", ar: "لاسي مانجو" }, price: 55 },
  { id: "coke", category: "drinks", name: { en: "Coke", ar: "كوكاكولا" }, price: 15 },
  { id: "water", category: "drinks", name: { en: "Water", ar: "مياه" }, price: 10 },
];

const ZONES: { id: string; name: Text; fee: number; minutes: number }[] = [
  { id: "maadi", name: { en: "Maadi", ar: "المعادي" }, fee: 25, minutes: 30 },
  { id: "zamalek", name: { en: "Zamalek", ar: "الزمالك" }, fee: 35, minutes: 40 },
  { id: "heliopolis", name: { en: "Heliopolis", ar: "مصر الجديدة" }, fee: 45, minutes: 50 },
];

const CUSTOMERS: { phone: string; name: string; address: string; zone: string }[] = [
  { phone: "01001234567", name: "Ahmed Samir", address: "12 Road 9, Maadi", zone: "maadi" },
  { phone: "01005551212", name: "Mona Adel", address: "4 Brazil St, Zamalek", zone: "zamalek" },
  { phone: "01112223344", name: "Karim Fathy", address: "30 Merghany St, Heliopolis", zone: "heliopolis" },
];

const APPS = ["Talabat", "elmenus", "Breadfast"];
const TABLES = Array.from({ length: 12 }, (_, i) => String(i + 1));

const VAT_RATE = 0.14;
const SERVICE_RATE = 0.12; // dine-in only

const money = (n: number) => `EGP ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const isChannel = (v: string | null): v is Channel => CHANNELS.some((c) => c.id === v);

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${bold ? "text-base font-bold" : "text-sm"}`}>
      <span className={bold ? undefined : "text-muted-foreground"}>{label}</span>
      <span className={bold ? undefined : "font-medium"}>{value}</span>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function OrderScreen() {
  const { t, language } = usePosTranslation();
  const params = useSearchParams();
  const [channel, setChannel] = useState<Channel>(() => (isChannel(params.get("channel")) ? (params.get("channel") as Channel) : "dineIn"));
  const [table, setTable] = useState(params.get("table") ?? "1");
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState("");
  const [app, setApp] = useState("");
  const [appRef, setAppRef] = useState("");

  const lines = ITEMS.filter((i) => qty[i.id]);
  const locked = lines.length > 0; // POS-3.1: the channel is fixed once the first item is on the order
  const needsCustomer = channel === "takeaway" || channel === "delivery";
  const zoneInfo = ZONES.find((z) => z.id === zone);

  const totals = useMemo(() => {
    const subtotal = lines.reduce((sum, i) => sum + i.price * qty[i.id], 0);
    const service = channel === "dineIn" ? subtotal * SERVICE_RATE : 0;
    const vat = (subtotal + service) * VAT_RATE;
    const delivery = channel === "delivery" ? (zoneInfo?.fee ?? 0) : 0;
    return { subtotal, service, vat, delivery, total: subtotal + service + vat + delivery };
  }, [lines, qty, channel, zoneInfo]);

  const digits = phone.replace(/\D/g, "");
  const matches = digits.length >= 3 ? CUSTOMERS.filter((c) => c.phone.includes(digits)) : [];
  const known = CUSTOMERS.find((c) => c.phone === digits);
  const isNewCustomer = digits.length === 11 && !known;

  const missing =
    lines.length === 0
      ? t("order.missing.items")
      : channel === "delivery" && !(digits.length === 11 && name && address && zone)
        ? t("order.missing.delivery")
        : channel === "app" && !(app && appRef)
          ? t("order.missing.app")
          : null;

  const add = (id: string, delta: number) =>
    setQty((q) => {
      const next = { ...q, [id]: Math.max(0, (q[id] ?? 0) + delta) };
      if (!next[id]) delete next[id];
      return next;
    });

  const pickCustomer = (c: (typeof CUSTOMERS)[number]) => {
    setPhone(c.phone);
    setName(c.name);
    setAddress(c.address);
    setZone(c.zone);
  };

  const sendButton = (
    <Button className={`w-full ${touch.primary}`} disabled={!!missing} asChild={!missing}>
      {missing ? <span>{t("order.send")}</span> : <Link href="/preview/check-payment">{t("order.send")}</Link>}
    </Button>
  );

  return (
    <PreviewPage
      appNameKey="nav.newOrder"
      title={t("order.title")}
      subtitle={t("order.subtitle")}
      back={{ href: "/preview", label: t("common.backToNewOrder") }}
      emptyTitle={t("order.emptyTitle")}
      emptyDesc={t("order.emptyDesc")}
      emptyIcon={UtensilsCrossed}
      width="max-w-7xl"
    >
      {/* POS-3.1: big channel tabs, locked after the first item */}
      <div role="tablist" aria-label={t("order.channel")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CHANNELS.map(({ id, icon: Icon }) => {
          const active = channel === id;
          return (
            <button
              key={id}
              role="tab"
              aria-selected={active}
              disabled={locked && !active}
              onClick={() => setChannel(id)}
              className={`flex h-16 items-center justify-center gap-2 rounded-xl border text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                active ? "border-primary bg-primary text-primary-foreground" : "border-border/70 bg-card hover:border-primary"
              }`}
            >
              <Icon className="size-5" />
              {t(`menu.channel.${id}`)}
              {locked && !active ? <Lock className="size-4" /> : null}
            </button>
          );
        })}
      </div>
      {locked ? (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Lock className="size-3.5" /> {t("order.channelLocked")}
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-5 pb-28 lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-0">
        <div className="min-w-0 space-y-4">
          {/* Order details for the chosen channel */}
          <Card>
            <CardContent className="space-y-3 pt-6">
              {channel === "dineIn" && (
                <Field label={t("order.table")} htmlFor="order-table">
                  <Select value={table} onValueChange={setTable}>
                    <SelectTrigger id="order-table" className={`${touch.comfortable} data-[size=default]:h-12`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TABLES.map((n) => (
                        <SelectItem key={n} value={n}>
                          {t("openOrder.table", { id: n })}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}

              {/* POS-3.4: the search opens on the phone number */}
              {needsCustomer && (
                <>
                  <Field label={t("order.phone")} htmlFor="order-phone">
                    <Input
                      id="order-phone"
                      type="tel"
                      inputMode="tel"
                      dir="ltr"
                      autoFocus
                      autoComplete="off"
                      className={touch.comfortable}
                      placeholder={t("order.phonePlaceholder")}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </Field>
                  {matches.length > 0 && !known ? (
                    <ul aria-label={t("order.matches")} className="divide-y rounded-lg border">
                      {matches.map((c) => (
                        <li key={c.phone}>
                          <button
                            type="button"
                            onClick={() => pickCustomer(c)}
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
                  ) : null}
                  {known ? (
                    <Badge variant="success">{t("order.knownCustomer")}</Badge>
                  ) : isNewCustomer ? (
                    <Badge variant="info">{t("order.newCustomer")}</Badge>
                  ) : digits.length >= 3 && matches.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t("order.noMatch")}</p>
                  ) : null}
                  <Field label={t("order.customerName")} htmlFor="order-name">
                    <Input id="order-name" className={touch.comfortable} value={name} onChange={(e) => setName(e.target.value)} />
                  </Field>
                </>
              )}

              {/* POS-3.5: zone picker next to the address */}
              {channel === "delivery" && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
                    <Field label={t("order.address")} htmlFor="order-address">
                      <Input
                        id="order-address"
                        className={touch.comfortable}
                        placeholder={t("delivery.addressPlaceholder")}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </Field>
                    <Field label={t("order.zone")} htmlFor="order-zone">
                      <Select value={zone} onValueChange={setZone}>
                        <SelectTrigger id="order-zone" className={`${touch.comfortable} data-[size=default]:h-12`}>
                          <SelectValue placeholder={t("order.pickZone")} />
                        </SelectTrigger>
                        <SelectContent>
                          {ZONES.map((z) => (
                            <SelectItem key={z.id} value={z.id}>
                              {z.name[language]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  {zoneInfo ? (
                    <p className="text-xs text-muted-foreground">
                      {t("order.zoneInfo", { fee: money(zoneInfo.fee), minutes: zoneInfo.minutes })}
                    </p>
                  ) : null}
                </>
              )}

              {/* POS-3.6: the app is part of the channel */}
              {channel === "app" && (
                <>
                  <div role="radiogroup" aria-label={t("order.app")} className="grid grid-cols-3 gap-2">
                    {APPS.map((a) => (
                      <Button
                        key={a}
                        role="radio"
                        aria-checked={app === a}
                        variant={app === a ? "default" : "outline"}
                        className={touch.comfortable}
                        onClick={() => setApp(a)}
                      >
                        {a}
                      </Button>
                    ))}
                  </div>
                  <Field label={t("order.appRef")} htmlFor="order-app-ref">
                    <Input
                      id="order-app-ref"
                      dir="ltr"
                      className={touch.comfortable}
                      placeholder="TLB-58213"
                      value={appRef}
                      onChange={(e) => setAppRef(e.target.value)}
                    />
                  </Field>
                  <p className="text-xs text-muted-foreground">{t("order.appNote")}</p>
                </>
              )}

              {channel === "takeaway" && <p className="text-xs text-muted-foreground">{t("order.takeawayNote")}</p>}
            </CardContent>
          </Card>

          {/* POS-3.2: touch item grid by category */}
          <div role="tablist" aria-label={t("order.categories")} className="flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => (
              <Button
                key={c.id}
                role="tab"
                aria-selected={category === c.id}
                variant={category === c.id ? "default" : "outline"}
                className={`shrink-0 ${touch.control}`}
                onClick={() => setCategory(c.id)}
              >
                {c.name[language]}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {ITEMS.filter((i) => i.category === category).map((i) => (
              <button
                key={i.id}
                type="button"
                onClick={() => add(i.id, 1)}
                aria-label={t("order.addItem", { name: i.name[language] })}
                className="relative flex min-h-24 flex-col justify-between rounded-xl border border-border/70 bg-card p-3 text-start shadow-xs transition-colors hover:border-primary active:bg-primary/[0.06]"
              >
                <span className="text-sm font-semibold">{i.name[language]}</span>
                <span className="text-sm text-muted-foreground">{money(i.price)}</span>
                {qty[i.id] ? (
                  <span className="absolute end-2 top-2 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {qty[i.id]}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        {/* POS-3.3: totals always visible (sticky on wide screens, bottom bar on narrow) */}
        <div className="min-w-0">
          <Card className="lg:sticky lg:top-4">
            <CardHeader>
              <CardTitle>{channel === "dineIn" ? t("order.ticketTable", { id: table }) : t("order.ticket")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {lines.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">{t("order.noItems")}</p>
              ) : (
                <ul className="space-y-2">
                  {lines.map((i) => (
                    <li key={i.id} className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{i.name[language]}</p>
                        <p className="text-xs text-muted-foreground">{money(i.price * qty[i.id])}</p>
                      </div>
                      <Button
                        size="icon"
                        variant="outline"
                        className={touch.control}
                        aria-label={qty[i.id] === 1 ? t("order.remove", { name: i.name[language] }) : t("order.less", { name: i.name[language] })}
                        onClick={() => add(i.id, -1)}
                      >
                        {qty[i.id] === 1 ? <Trash2 /> : <Minus />}
                      </Button>
                      <span className="w-6 text-center text-sm font-semibold">{qty[i.id]}</span>
                      <Button
                        size="icon"
                        variant="outline"
                        className={touch.control}
                        aria-label={t("order.more", { name: i.name[language] })}
                        onClick={() => add(i.id, 1)}
                      >
                        <Plus />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <Separator />
              <Row label={t("checkPayment.row.subtotal")} value={money(totals.subtotal)} />
              {channel === "dineIn" && (
                <Row label={t("order.service", { rate: Math.round(SERVICE_RATE * 100) })} value={money(totals.service)} />
              )}
              <Row label={t("order.vat", { rate: Math.round(VAT_RATE * 100) })} value={money(totals.vat)} />
              {channel === "delivery" && <Row label={t("delivery.fee")} value={money(totals.delivery)} />}
              <Separator />
              <Row label={t("checkPayment.row.total")} value={money(totals.total)} bold />
              {missing ? <p className="text-xs text-muted-foreground">{missing}</p> : null}
              <div className="hidden space-y-2 lg:block">
                {sendButton}
                <Button variant="ghost" className={`w-full ${touch.control}`} disabled={!locked} onClick={() => setQty({})}>
                  {t("order.clear")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Narrow screens: the total and the send button stay pinned to the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="shrink-0">
            <p className="text-xs text-muted-foreground">{t("order.itemCount", { count: lines.reduce((s, i) => s + qty[i.id], 0) })}</p>
            <p className="text-base font-bold">{money(totals.total)}</p>
          </div>
          <div className="flex-1">{sendButton}</div>
        </div>
      </div>
    </PreviewPage>
  );
}

export default function OrderPreview() {
  return (
    <Suspense>
      <OrderScreen />
    </Suspense>
  );
}
