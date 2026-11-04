"use client";

import * as React from "react";
import { Ban, Repeat, UtensilsCrossed, XCircle } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  Label,
  notify,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import type { Station } from "@/lib/menu-api";
import { ORDER, pick, stationKey, type Text } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-4.3 The kitchen or the bar cannot make an item. Sold-out items  */
/* are greyed out on every terminal of the branch. A line that can't   */
/* be made is cancelled without waste, swapped for a substitute from   */
/* the same station with manager approval, or its item is marked sold  */
/* out. Every case is audited. Demo data only.                         */
/* ------------------------------------------------------------------ */

type Item = { id: string; name: Text; price: number; station: Station };

// every item of the demo order is on the grid, kitchen and bar, so marking one sold out greys it here too
const ITEMS: Item[] = [
  { id: "tikka", name: { en: "Chicken tikka", ar: "تكا فراخ" }, price: 185, station: "Kitchen" },
  { id: "butter", name: { en: "Butter chicken", ar: "زبدة فراخ" }, price: 220, station: "Kitchen" },
  { id: "naan", name: { en: "Garlic naan", ar: "خبز نان بالثوم" }, price: 25, station: "Kitchen" },
  { id: "seekh", name: { en: "Seekh kebab", ar: "سيخ كباب" }, price: 210, station: "Kitchen" },
  { id: "lamb", name: { en: "Lamb chops", ar: "ريش ضاني" }, price: 320, station: "Kitchen" },
  { id: "paneer", name: { en: "Paneer tikka", ar: "تكا بانير" }, price: 160, station: "Kitchen" },
  { id: "lassi", name: { en: "Mango lassi", ar: "لاسي مانجو" }, price: 70, station: "Bar" },
  { id: "coke", name: { en: "Coke", ar: "كوكاكولا" }, price: 30, station: "Bar" },
  { id: "lime", name: { en: "Fresh lime", ar: "ليمون فريش" }, price: 45, station: "Bar" },
  { id: "chai", name: { en: "Masala chai", ar: "شاي ماسالا" }, price: 40, station: "Bar" },
];
const GRID_STATIONS: Station[] = ["Kitchen", "Bar"];
const MAX_TRIES = 5;

type Choice = "cancel" | "substitute" | "soldOut";
type Outcome = { kind: Choice; substitute?: Text; approver?: string };

const CHOICES: { id: Choice; icon: React.ElementType }[] = [
  { id: "cancel", icon: XCircle },
  { id: "substitute", icon: Repeat },
  { id: "soldOut", icon: Ban },
];

// the E1 demo manager (see approval.hint)
const DEMO_MANAGER = { username: "pos.manager", pin: "1234", name: { en: "Mona Kamal", ar: "منى كمال" } };

const money = (n: number) => `EGP ${n.toFixed(2)}`;

function CantMakeDialog({
  line,
  soldOut,
  onClose,
  onDone,
}: {
  line: (typeof ORDER.lines)[number] | null;
  soldOut: Set<string>;
  onClose: () => void;
  onDone: (outcome: Outcome) => void;
}) {
  const { t, language } = usePosTranslation();
  const [choice, setChoice] = React.useState<Choice | null>(null);
  const [substitute, setSubstitute] = React.useState<string | null>(null);
  const [approver, setApprover] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [wrong, setWrong] = React.useState(0);
  // a substitute comes from the same station: a drink for a drink, a dish for a dish
  const options = ITEMS.filter((i) => i.station === line?.station && !soldOut.has(i.id) && i.name.en !== line?.name.en);

  function confirm() {
    if (!choice) return setError(t("kitchen.cant.needChoice"));
    if (choice === "substitute") {
      if (wrong >= MAX_TRIES) return setError(t("approval.lockedOut"));
      if (!substitute) return setError(t("kitchen.cant.needSubstitute"));
      if (!approver.trim()) return setError(t("approval.needApprover"));
      if (pin.length < 4) return setError(t("approval.needPin"));
      if (approver.trim() !== DEMO_MANAGER.username || pin !== DEMO_MANAGER.pin) {
        setPin("");
        setWrong((n) => n + 1);
        return setError(wrong + 1 >= MAX_TRIES ? t("approval.lockedOut") : t("approval.wrongPin", { left: MAX_TRIES - wrong - 1 }));
      }
      const item = ITEMS.find((i) => i.id === substitute)!;
      return onDone({ kind: "substitute", substitute: item.name, approver: pick(DEMO_MANAGER.name, language) });
    }
    onDone({ kind: choice });
  }

  return (
    <Dialog open={line !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("kitchen.cant.title", { item: line ? pick(line.name, language) : "" })}</DialogTitle>
          <DialogDescription>{t("kitchen.cant.desc")}</DialogDescription>
        </DialogHeader>

        <div role="radiogroup" aria-label={t("kitchen.cant.title", { item: "" })} className="space-y-2">
          {CHOICES.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={choice === id}
              onClick={() => {
                setChoice(id);
                setError(null);
              }}
              className={cn(
                "flex min-h-14 w-full items-start gap-3 rounded-xl border p-3 text-start transition-colors",
                choice === id ? "border-primary bg-primary/[0.06] ring-2 ring-primary/30" : "border-border/70 hover:border-primary",
              )}
            >
              <Icon className={cn("mt-0.5 size-5 shrink-0", choice === id ? "text-primary" : "text-muted-foreground")} />
              <span>
                <span className="block text-sm font-semibold">{t(`kitchen.cant.${id}`)}</span>
                <span className="block text-xs text-muted-foreground">{t(`kitchen.cant.${id}Desc`)}</span>
              </span>
            </button>
          ))}
        </div>

        {choice === "substitute" ? (
          <div className="space-y-3 rounded-xl border border-dashed p-3">
            <div className="space-y-1.5">
              <Label>{t("kitchen.cant.pickSubstitute")}</Label>
              <div role="radiogroup" aria-label={t("kitchen.cant.pickSubstitute")} className="grid grid-cols-2 gap-2">
                {options.map((i) => (
                  <Button
                    key={i.id}
                    role="radio"
                    aria-checked={substitute === i.id}
                    variant={substitute === i.id ? "default" : "outline"}
                    className={touch.control}
                    onClick={() => setSubstitute(i.id)}
                  >
                    {pick(i.name, language)}
                  </Button>
                ))}
              </div>
            </div>
            <p className="text-xs font-medium">{t("kitchen.cant.needsApproval")}</p>
            <div className="space-y-1.5">
              <Label htmlFor="sub-approver">{t("approval.approver")}</Label>
              <Input id="sub-approver" dir="ltr" autoComplete="off" className={touch.comfortable} value={approver} onChange={(e) => setApprover(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("approval.pin")}</Label>
              <div className="flex">
                <div dir="ltr">
                  <InputOTP maxLength={4} inputMode="numeric" value={pin} onChange={setPin} aria-label={t("approval.pin")}>
                    <InputOTPGroup>
                      {[0, 1, 2, 3].map((i) => (
                        <InputOTPSlot key={i} index={i} className="size-11 text-base [-webkit-text-security:disc]" />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{t("approval.hint")}</p>
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="text-xs text-danger-foreground">
            {error}
          </p>
        ) : null}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.control}>{t("common.cancel")}</Button>
          </DialogClose>
          <Button className={touch.control} onClick={confirm}>{t("kitchen.cant.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function UnavailablePreview() {
  const { t, language } = usePosTranslation();
  const [soldOut, setSoldOut] = React.useState<Set<string>>(() => new Set(["lamb"]));
  const [outcomes, setOutcomes] = React.useState<Record<number, Outcome>>({});
  const [open, setOpen] = React.useState<number | null>(null);
  // every line of the order can be reported, from the kitchen or the bar
  const orderLines = ORDER.lines.map((l, i) => ({ ...l, index: i }));

  function done(index: number, outcome: Outcome) {
    setOutcomes((o) => ({ ...o, [index]: outcome }));
    if (outcome.kind === "soldOut") {
      const item = ITEMS.find((i) => i.name.en === ORDER.lines[index].name.en);
      if (item) setSoldOut((s) => new Set(s).add(item.id));
    }
    setOpen(null);
    notify.success(t("kitchen.cant.logged"));
  }

  const outcomeText = (o: Outcome) =>
    o.kind === "substitute"
      ? t("kitchen.cant.result.substitute", { item: o.substitute ? pick(o.substitute, language) : "", name: o.approver ?? "" })
      : t(`kitchen.cant.result.${o.kind}`);

  return (
    <PreviewPage
      appNameKey="nav.kitchen"
      back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }}
      next={{ href: "/preview/kitchen/reprint", label: t("kitchen.hub.reprint") }}
      title={t("kitchen.unavailable.title")}
      subtitle={t("kitchen.unavailable.subtitle")}
      emptyIcon={UtensilsCrossed}
      emptyTitle={t("kitchen.unavailable.emptyTitle")}
      emptyDesc={t("kitchen.unavailable.emptyDesc")}
      width="max-w-7xl"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* the order screen's item grid: sold-out items are greyed out and can't be tapped */}
        <Card>
          <CardHeader>
            <CardTitle>{t("kitchen.unavailable.grid")}</CardTitle>
          </CardHeader>
          <CardContent>
            {GRID_STATIONS.map((station) => (
              <section key={station} className="mt-4 first:mt-0" aria-label={t(stationKey(station))}>
                <h3 className="mb-2 text-xs font-semibold text-muted-foreground">{t(stationKey(station))}</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {ITEMS.filter((i) => i.station === station).map((i) => {
                    const out = soldOut.has(i.id);
                    return (
                      <button
                        key={i.id}
                        type="button"
                        disabled={out}
                        aria-label={out ? t("kitchen.unavailable.soldOutItem", { name: pick(i.name, language) }) : t("order.addItem", { name: pick(i.name, language) })}
                        className={cn(
                          "relative flex min-h-24 flex-col justify-between rounded-xl border p-3 text-start transition-colors",
                          out
                            ? "cursor-not-allowed border-dashed border-border bg-muted/40 text-muted-foreground grayscale"
                            : "border-border/70 bg-card shadow-xs hover:border-primary active:bg-primary/[0.06]",
                        )}
                      >
                        <span className={cn("text-sm font-semibold", out && "line-through decoration-2")}>{pick(i.name, language)}</span>
                        <span className={cn("text-sm", out && "line-through")}>{money(i.price)}</span>
                        {out ? (
                          <Badge variant="secondary" className="mt-1 w-fit">
                            <Ban /> {t("kitchen.unavailable.soldOut")}
                          </Badge>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">{t("kitchen.unavailable.soldOutList")}</p>
              {soldOut.size === 0 ? (
                <p className="text-xs text-muted-foreground">{t("kitchen.unavailable.noneSoldOut")}</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {ITEMS.filter((i) => soldOut.has(i.id)).map((i) => (
                    <li key={i.id} className="flex items-center gap-2 rounded-lg border px-2 py-1 text-sm">
                      {pick(i.name, language)}
                      <Button
                        variant="ghost"
                        className={touch.control}
                        onClick={() => {
                          setSoldOut((s) => {
                            const next = new Set(s);
                            next.delete(i.id);
                            return next;
                          });
                          notify.success(t("kitchen.cant.logged"));
                        }}
                      >
                        {t("kitchen.unavailable.availableAgain")}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted-foreground">{t("kitchen.unavailable.everyTerminal")}</p>
            </div>
          </CardContent>
        </Card>

        {/* an order already sent to the kitchen: any line can be reported as "can't make it" */}
        <Card>
          <CardHeader>
            <CardTitle>{t("kitchen.tickets.sentOrder", { number: ORDER.number, table: ORDER.table })}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {orderLines.map((l) => {
                const o = outcomes[l.index];
                return (
                  <li key={l.index} className="space-y-1.5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className={cn("text-sm font-medium", o && o.kind !== "substitute" && "text-muted-foreground line-through")}>
                          <span dir="ltr">{l.qty}×</span> {pick(l.name, language)}
                        </span>
                        <Badge variant="outline">{t(stationKey(l.station))}</Badge>
                      </span>
                      {o ? null : (
                        <Button variant="outline" className={touch.control} onClick={() => setOpen(l.index)}>
                          {t("kitchen.cant.open")}
                        </Button>
                      )}
                    </div>
                    {o ? <Badge variant={o.kind === "substitute" ? "info" : "secondary"}>{outcomeText(o)}</Badge> : null}
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">{t("kitchen.unavailable.stationNote")}</p>
          </CardContent>
        </Card>
      </div>

      <CantMakeDialog
        key={open ?? "closed"}
        line={open === null ? null : ORDER.lines[open]}
        soldOut={soldOut}
        onClose={() => setOpen(null)}
        onDone={(outcome) => open !== null && done(open, outcome)}
      />
    </PreviewPage>
  );
}
