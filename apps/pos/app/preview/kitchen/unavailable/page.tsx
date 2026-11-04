"use client";

import * as React from "react";
import { Ban, Minus, Plus, Repeat, Trash2, UtensilsCrossed, XCircle } from "lucide-react";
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
import { translateKey } from "@/lib/i18n";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import type { Station } from "@/lib/menu-api";
import { DEFAULT_LANGUAGE, ORDER, pick, stationKey, Ticket, type Text, type TicketLine } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-4.3 The kitchen or the bar cannot make an item. Sold-out items  */
/* are greyed out on every terminal of the branch. A line that can't   */
/* be made is cancelled (with or without waste), swapped for one from  */
/* the same station, or its item is marked sold out. A substitute, a   */
/* sold-out mark and undoing one need a manager. Sold-out marks clear  */
/* when the next business day starts. Every case is audited. Demo.     */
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
// demo: when the branch's business day starts, which clears every sold-out mark. The real time
// would come from the branch settings, which don't have it yet.
const DAY_START = "06:00";
const clock = () => new Date().toTimeString().slice(0, 5);

// "waste": the kitchen had already made it, so it is cancelled and recorded as waste
type Choice = "cancel" | "waste" | "substitute" | "soldOut";
/** `count` is how many of the line it covers ("1 of 2"); `delta` is what it changes on the bill. */
type Outcome = { kind: Choice; count: number; delta: number; at: string; substitute?: Text; approver?: Text };
/** Who approved a sold-out mark, and when. */
type SoldOutMark = { by: Text; at: string };

const CHOICES: { id: Choice; icon: React.ElementType }[] = [
  { id: "cancel", icon: XCircle },
  { id: "waste", icon: Trash2 },
  { id: "substitute", icon: Repeat },
  { id: "soldOut", icon: Ban },
];

// the E1 demo manager (see approval.hint)
const DEMO_MANAGER = { username: "pos.manager", pin: "1234", name: { en: "Mona Kamal", ar: "منى كمال" } };

const money = (n: number) => `EGP ${n.toFixed(2)}`;
/** A bill change with its sign: +25.00, −185.00. Isolated left-to-right so Arabic text keeps the sign before the number. */
const signed = (n: number) => `\u2066${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(2)}\u2069`;
/** The menu price of an order line (demo: looked up by name). */
const priceOf = (line: (typeof ORDER.lines)[number]) => ITEMS.find((i) => i.name.en === line.name.en)?.price ?? 0;

type Approval = { approver: string; pin: string; wrong: number };
const NO_APPROVAL: Approval = { approver: "", pin: "", wrong: 0 };

/**
 * One manager approval for this screen: a substitute, a sold-out mark and making an item available
 * again all ask for it. `check` returns the manager, or the message to show. Demo: the real branch
 * checks the PIN on the server and counts the wrong tries there.
 */
function useManagerApproval() {
  const { t } = usePosTranslation();
  const [value, setValue] = React.useState<Approval>(NO_APPROVAL);
  function check(): { name: Text } | { error: string } {
    if (value.wrong >= MAX_TRIES) return { error: t("approval.lockedOut") };
    if (!value.approver.trim()) return { error: t("approval.needApprover") };
    if (value.pin.length < 4) return { error: t("approval.needPin") };
    if (value.approver.trim() !== DEMO_MANAGER.username || value.pin !== DEMO_MANAGER.pin) {
      const wrong = value.wrong + 1;
      setValue({ ...value, pin: "", wrong });
      return { error: wrong >= MAX_TRIES ? t("approval.lockedOut") : t("approval.wrongPin", { left: MAX_TRIES - wrong }) };
    }
    return { name: DEMO_MANAGER.name };
  }
  return { value, setValue, check };
}

/** The manager's fields, the same wherever this screen asks for an approval. */
function ManagerApprovalFields({ id, note, value, onChange }: { id: string; note: string; value: Approval; onChange: (value: Approval) => void }) {
  const { t } = usePosTranslation();
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium">{note}</p>
      <div className="space-y-1.5">
        <Label htmlFor={id}>{t("approval.approver")}</Label>
        <Input id={id} dir="ltr" autoComplete="off" className={touch.comfortable} value={value.approver} onChange={(e) => onChange({ ...value, approver: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label>{t("approval.pin")}</Label>
        <div className="flex">
          <div dir="ltr">
            <InputOTP maxLength={4} inputMode="numeric" value={value.pin} onChange={(pin) => onChange({ ...value, pin })} aria-label={t("approval.pin")}>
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
  );
}

function CantMakeDialog({
  line,
  soldOut,
  onClose,
  onDone,
}: {
  line: (typeof ORDER.lines)[number] | null;
  soldOut: Record<string, SoldOutMark>;
  onClose: () => void;
  onDone: (outcome: Outcome) => void;
}) {
  const { t, language } = usePosTranslation();
  const [choice, setChoice] = React.useState<Choice | null>(null);
  const [substitute, setSubstitute] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const approval = useManagerApproval();
  // a substitute comes from the same station: a drink for a drink, a dish for a dish
  const options = ITEMS.filter((i) => i.station === line?.station && !(i.id in soldOut) && i.name.en !== line?.name.en);
  // part of a line can be affected: 1 of 2 tikka can't be made, the other one can
  const [count, setCount] = React.useState(line?.qty ?? 1);
  const price = line ? priceOf(line) : 0;
  const picked = ITEMS.find((i) => i.id === substitute);
  // what the choice does to the bill: a cancel takes the items off, a substitute charges the difference
  const delta = choice === "substitute" ? (picked ? count * (picked.price - price) : null) : choice ? -count * price : null;

  function confirm() {
    if (!choice) return setError(t("kitchen.cant.needChoice"));
    const at = clock();
    if (choice === "cancel" || choice === "waste") return onDone({ kind: choice, count, delta: -count * price, at });
    if (choice === "substitute" && !picked) return setError(t("kitchen.cant.needSubstitute"));
    // a substitute and a sold-out mark both need a manager
    const result = approval.check();
    if ("error" in result) return setError(result.error);
    if (choice === "substitute" && picked) {
      return onDone({ kind: "substitute", count, delta: count * (picked.price - price), at, substitute: picked.name, approver: result.name });
    }
    onDone({ kind: "soldOut", count, delta: -count * price, at, approver: result.name });
  }

  return (
    <Dialog open={line !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("kitchen.cant.title", { item: line ? pick(line.name, language) : "" })}</DialogTitle>
          <DialogDescription>{t("kitchen.cant.desc")}</DialogDescription>
        </DialogHeader>

        {line && line.qty > 1 ? (
          <div className="flex items-center justify-between gap-3">
            <Label id="cant-count">{t("kitchen.cant.howMany")}</Label>
            <div role="group" aria-labelledby="cant-count" className="flex items-center gap-2">
              <Button variant="outline" size="icon" className={touch.control} aria-label={t("kitchen.cant.fewer")} disabled={count <= 1} onClick={() => setCount((n) => n - 1)}>
                <Minus />
              </Button>
              <span className="min-w-16 text-center text-sm font-semibold" aria-live="polite">
                {t("kitchen.cant.countOf", { n: count, qty: line.qty })}
              </span>
              <Button variant="outline" size="icon" className={touch.control} aria-label={t("kitchen.cant.more")} disabled={count >= line.qty} onClick={() => setCount((n) => n + 1)}>
                <Plus />
              </Button>
            </div>
          </div>
        ) : null}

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
                    className={cn("h-auto min-h-11 flex-col gap-0 py-1.5", touch.control)}
                    onClick={() => setSubstitute(i.id)}
                  >
                    {pick(i.name, language)}
                    {/* the price, and what swapping one changes on the bill */}
                    <span dir="ltr" className="text-xs font-normal opacity-80">
                      {money(i.price)} · {signed(i.price - price)}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
            <ManagerApprovalFields id="sub-approver" note={t("kitchen.cant.needsApproval")} value={approval.value} onChange={approval.setValue} />
          </div>
        ) : null}

        {choice === "soldOut" ? (
          <div className="rounded-xl border border-dashed p-3">
            <ManagerApprovalFields id="soldout-approver" note={t("kitchen.cant.soldOutNeedsApproval")} value={approval.value} onChange={approval.setValue} />
          </div>
        ) : null}

        {/* what the choice changes on the bill, and the slip the station gets */}
        {line && delta !== null ? (
          <div className="space-y-0.5 text-sm">
            <p className="font-semibold">
              {t("kitchen.cant.billChange")}{" "}
              <span dir="ltr">{signed(delta)}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              {t(choice === "substitute" ? "kitchen.cant.noticeChange" : "kitchen.cant.noticeCancel", { station: t(stationKey(line.station)) })}
            </p>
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

/** Making a sold-out item available again before the day ends needs a manager too. */
function AvailableAgainDialog({ item, onClose, onDone }: { item: Item | null; onClose: () => void; onDone: () => void }) {
  const { t, language } = usePosTranslation();
  const [error, setError] = React.useState<string | null>(null);
  const approval = useManagerApproval();

  function confirm() {
    const result = approval.check();
    if ("error" in result) return setError(result.error);
    onDone();
  }

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("kitchen.unavailable.availableTitle", { item: item ? pick(item.name, language) : "" })}</DialogTitle>
          <DialogDescription>{t("kitchen.unavailable.availableDesc")}</DialogDescription>
        </DialogHeader>
        <ManagerApprovalFields id="available-approver" note={t("kitchen.unavailable.needsManager")} value={approval.value} onChange={approval.setValue} />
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
  const [soldOut, setSoldOut] = React.useState<Record<string, SoldOutMark>>(() => ({ lamb: { by: DEMO_MANAGER.name, at: "12:10" } }));
  const [outcomes, setOutcomes] = React.useState<Record<number, Outcome>>({});
  const [open, setOpen] = React.useState<number | null>(null);
  const [restoring, setRestoring] = React.useState<string | null>(null);
  // every line of the order can be reported, from the kitchen or the bar
  const orderLines = ORDER.lines.map((l, i) => ({ ...l, index: i }));

  function done(index: number, outcome: Outcome) {
    setOutcomes((o) => ({ ...o, [index]: outcome }));
    if (outcome.kind === "soldOut") {
      const item = ITEMS.find((i) => i.name.en === ORDER.lines[index].name.en);
      if (item && outcome.approver) setSoldOut((s) => ({ ...s, [item.id]: { by: outcome.approver!, at: clock() } }));
    }
    setOpen(null);
    notify.success(t("kitchen.cant.logged"));
  }

  const outcomeText = (o: Outcome, qty: number) =>
    t(`kitchen.cant.result.${o.kind}`, {
      n: o.count,
      qty,
      item: o.substitute ? pick(o.substitute, language) : "",
      name: o.approver ? pick(o.approver, language) : "",
      delta: signed(o.delta),
    });

  /** The slip the station gets: a cancel for the items it must stop, or a change with what to make instead. */
  function slipLines(index: number, o: Outcome): TicketLine[] {
    const line = ORDER.lines[index];
    if (o.kind !== "substitute" || !o.substitute) return [{ qty: o.count, name: line.name, station: line.station }];
    const instead = (lang: "en" | "ar") => translateKey(lang, "kitchen.ticket.instead", { item: line.name[lang] });
    return [{ qty: o.count, name: o.substitute, note: { en: instead("en"), ar: instead("ar") }, station: line.station }];
  }
  const slips = Object.entries(outcomes).map(([index, o]) => ({ index: Number(index), o }));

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
                    const out = i.id in soldOut;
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
              {Object.keys(soldOut).length === 0 ? (
                <p className="text-xs text-muted-foreground">{t("kitchen.unavailable.noneSoldOut")}</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {ITEMS.filter((i) => i.id in soldOut).map((i) => (
                    <li key={i.id} className="flex items-center gap-3 rounded-lg border ps-3 pe-1 py-1 text-sm">
                      <span>
                        <span className="block font-medium">{pick(i.name, language)}</span>
                        <span className="block text-xs text-muted-foreground">
                          {t("kitchen.unavailable.markedBy", { name: pick(soldOut[i.id].by, language), time: soldOut[i.id].at })}
                        </span>
                      </span>
                      <Button variant="ghost" className={touch.control} onClick={() => setRestoring(i.id)}>
                        {t("kitchen.unavailable.availableAgain")}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted-foreground">{t("kitchen.unavailable.everyTerminal")}</p>
              <p className="text-xs text-muted-foreground">{t("kitchen.unavailable.dailyReset", { time: DAY_START })}</p>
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
                        <span className={cn("text-sm font-medium", o && o.kind !== "substitute" && o.count === l.qty && "text-muted-foreground line-through")}>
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
                    {o ? <Badge variant={o.kind === "substitute" ? "info" : "secondary"} className="h-auto whitespace-normal">{outcomeText(o, l.qty)}</Badge> : null}
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">{t("kitchen.unavailable.stationNote")}</p>
            {slips.length > 0 ? (
              <div className="mt-4 space-y-2 border-t pt-4">
                <p className="text-sm font-semibold">{t("kitchen.cant.slips")}</p>
                <div className="flex flex-col items-center gap-4 rounded-xl bg-muted/40 p-4">
                  {slips.map(({ index, o }) => {
                    const station = ORDER.lines[index].station;
                    return (
                      <Ticket
                        key={index}
                        station={station}
                        lines={slipLines(index, o)}
                        order={{ ...ORDER, time: o.at }}
                        language={DEFAULT_LANGUAGE[station]}
                        notice={o.kind === "substitute" ? "change" : o.kind === "waste" ? "waste" : "cancel"}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <CantMakeDialog
        key={`cant-${open ?? "closed"}`}
        line={open === null ? null : ORDER.lines[open]}
        soldOut={soldOut}
        onClose={() => setOpen(null)}
        onDone={(outcome) => open !== null && done(open, outcome)}
      />

      <AvailableAgainDialog
        key={`available-${restoring ?? "closed"}`}
        item={ITEMS.find((i) => i.id === restoring) ?? null}
        onClose={() => setRestoring(null)}
        onDone={() => {
          setSoldOut((s) => {
            const next = { ...s };
            if (restoring) delete next[restoring];
            return next;
          });
          setRestoring(null);
          notify.success(t("kitchen.cant.logged"));
        }}
      />
    </PreviewPage>
  );
}
