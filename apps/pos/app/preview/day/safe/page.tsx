"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus } from "lucide-react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Input,
  Label,
  notify,
  Skeleton,
  Textarea,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { addMove, cents, MANAGER, parseAmount, pick, SAFE_OPENING, safeBalance, StateView, useDay, useMoney, useScreenState, type SafeMove } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-7.1 Cash safe ledger. The balance stays at the top of the       */
/* screen while scrolling; under it, every movement of the day with   */
/* the balance after it. Demo data only.                              */
/* ------------------------------------------------------------------ */

/** What a manager records here; floats, drops and expenses come from the shift and expense screens. */
const ADD_KINDS = ["bank", "change"] as const;
type AddKind = (typeof ADD_KINDS)[number];

function BalanceBar({ balance, moves }: { balance: number; moves: SafeMove[] }) {
  const { t } = usePosTranslation();
  const money = useMoney();
  const into = cents(moves.filter((m) => m.amount > 0).reduce((s, m) => s + m.amount, 0));
  const out = cents(moves.filter((m) => m.amount < 0).reduce((s, m) => s - m.amount, 0));
  return (
    // POS-7.1: the balance is always visible, so it sticks to the top of the screen
    <div className="sticky top-0 z-10 -mx-1 bg-background/95 px-1 pb-3 pt-1 backdrop-blur">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs">
        <div>
          <p className="text-sm text-muted-foreground">{t("day.safe.balance")}</p>
          <p className="text-3xl font-bold">{money(balance)}</p>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("day.safe.balanceLine", { opening: money(SAFE_OPENING), into: money(into), out: money(out) })}
        </p>
      </div>
    </div>
  );
}

function SafeScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const state = useScreenState();
  const day = useDay();
  const [adding, setAdding] = React.useState(false);
  const [kind, setKind] = React.useState<AddKind | null>(null);
  const [amountRaw, setAmountRaw] = React.useState("");
  const [ref, setRef] = React.useState("");
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={
          <>
            <Skeleton className="h-24 w-full rounded-xl" />
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </>
        }
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("day.safe.errorTitle")} />;

  // the empty state still shows the balance: it is carried from yesterday's close
  const moves = state === "empty" ? [] : day.moves;
  const balance = state === "empty" ? SAFE_OPENING : safeBalance();
  // newest first, each with the balance right after it
  let running = SAFE_OPENING;
  const rows = moves.map((m) => ({ ...m, after: (running = cents(running + m.amount)) })).reverse();

  function startAdd() {
    setKind(null);
    setAmountRaw("");
    setRef("");
    setNote("");
    setError(null);
    setAdding(true);
  }

  function save() {
    if (!kind) return setError(t("day.safe.add.needKind"));
    const amount = parseAmount(amountRaw);
    if (amount === null || amount <= 0) return setError(t("day.amountBad"));
    if (kind === "bank" && amount > balance) return setError(t("day.safe.add.overBalance", { balance: money(balance) }));
    if (kind === "bank" && !ref.trim()) return setError(t("day.safe.add.needRef"));
    addMove({
      kind,
      amount: kind === "bank" ? -amount : amount,
      by: MANAGER,
      detail: note.trim() ? { en: note.trim(), ar: note.trim() } : undefined,
      ref: ref.trim().toUpperCase() || undefined,
    });
    setAdding(false);
    notify.success(t("day.safe.add.saved"));
  }

  return (
    <div>
      <BalanceBar balance={balance} moves={moves} />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{t("day.safe.ledgerTitle")}</h2>
        <Button className={touch.comfortable} onClick={startAdd}>
          <Plus /> {t("day.safe.add.button")}
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState className="rounded-xl border bg-card p-10" icon={Landmark} title={t("day.safe.emptyTitle")} description={t("day.safe.emptyDesc")} />
      ) : (
        <ul className="space-y-2">
          {rows.map((m) => (
            <li key={m.id} className="flex min-h-16 items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
              <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", m.amount > 0 ? "bg-success/[0.1] text-success" : "bg-muted text-muted-foreground")}>
                {m.amount > 0 ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{t(`day.safe.kind.${m.kind}`)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  <span dir="ltr">{m.time}</span>
                  {m.detail ? ` · ${pick(m.detail, language)}` : ""} · {pick(m.by, language)}
                  {m.ref ? (
                    <>
                      {" · "}
                      <span dir="ltr">{m.ref}</span>
                    </>
                  ) : null}
                </p>
              </div>
              <div className="text-end">
                <p className={cn("text-sm font-bold", m.amount > 0 && "text-success")}>
                  {m.amount > 0 ? "+" : "−"}
                  {money(Math.abs(m.amount))}
                </p>
                <p className="text-xs text-muted-foreground">{t("day.safe.after", { amount: money(m.after) })}</p>
              </div>
            </li>
          ))}
          <li className="flex items-center justify-between rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
            <span>{t("day.safe.openingRow")}</span>
            <span>{money(SAFE_OPENING)}</span>
          </li>
        </ul>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("day.safe.add.title")}</DialogTitle>
            <DialogDescription>{t("day.safe.add.desc")}</DialogDescription>
          </DialogHeader>
          <form
            id="safe-move"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div role="radiogroup" aria-label={t("day.safe.add.kind")} className="grid gap-2">
              {ADD_KINDS.map((k) => (
                <Button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={kind === k}
                  variant={kind === k ? "default" : "outline"}
                  className={cn("h-auto justify-start py-2.5 text-start", touch.comfortable)}
                  onClick={() => {
                    setKind(k);
                    setError(null);
                  }}
                >
                  <span>
                    <span className="block font-semibold">{t(`day.safe.kind.${k}`)}</span>
                    <span className="block text-xs font-normal opacity-80">{t(`day.safe.add.${k}Desc`)}</span>
                  </span>
                </Button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="move-amount">{t("day.amount")}</Label>
              <Input id="move-amount" dir="ltr" inputMode="decimal" placeholder="0.00" className={cn("max-w-40", touch.comfortable)} value={amountRaw} onChange={(e) => {
                  setAmountRaw(e.target.value);
                  setError(null);
                }} />
            </div>
            {kind === "bank" ? (
              <div className="space-y-1.5">
                <Label htmlFor="move-ref">{t("day.safe.add.ref")}</Label>
                <Input id="move-ref" dir="ltr" autoComplete="off" className={cn("max-w-56 uppercase", touch.comfortable)} value={ref} onChange={(e) => {
                    setRef(e.target.value);
                    setError(null);
                  }} />
                <p className="text-xs text-muted-foreground">{t("day.safe.add.refHint")}</p>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="move-note">{t("day.noteOptional")}</Label>
              <Textarea id="move-note" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
          </form>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>
                {t("common.cancel")}
              </Button>
            </DialogClose>
            <Button type="submit" form="safe-move" className={touch.control}>
              {t("day.safe.add.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SafePreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.day"
      back={{ href: "/preview/day", label: t("day.backToHub") }}
      next={{ href: "/preview/day/expenses", label: t("day.hub.expenses") }}
      title={t("day.safe.title")}
      subtitle={t("day.safe.subtitle")}
      width="max-w-4xl"
    >
      <React.Suspense>
        <SafeScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
