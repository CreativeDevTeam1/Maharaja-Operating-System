"use client";

import * as React from "react";
import { ChefHat, Minus, Plus, Undo2, Utensils, XCircle } from "lucide-react";
import {
  Badge,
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
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  Label,
  notify,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useMoney } from "../../payment/_parts";
import {
  addCancellation,
  cents,
  DEMO_APPROVER,
  ORDER,
  PIN_TRIES,
  pick,
  REASONS,
  STAFF,
  StateView,
  useScreenState,
  type Outcome,
  type Reason,
  type SentLine,
} from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-10.1 / 10.2 Cancel a sent line or the whole order, on the      */
/* counter POS (there is no kitchen screen). The reason first, then   */
/* two clear choices: Not cooked returns the held ingredients to      */
/* stock; Cooked is waste at recipe cost and needs the person         */
/* responsible. Both need a manager's approval, in the same dialog.   */
/* Demo data only.                                                    */
/* ------------------------------------------------------------------ */

/** What is being cancelled: one line (with how many) or every line left on the order. */
type Target = { kind: "line"; line: SentLine } | { kind: "order" };
type Cancelled = { qty: number; outcome: Outcome };

function CancelDialog({
  target,
  left,
  onClose,
  onDone,
}: {
  target: Target | null;
  /** What is still on the order, per line id. */
  left: Record<string, number>;
  onClose: () => void;
  onDone: (cancelled: { line: SentLine; qty: number }[], outcome: Outcome, reason: Reason, responsible: string | null, approver: string) => void;
}) {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const max = target?.kind === "line" ? left[target.line.id] : 0;
  const [count, setCount] = React.useState(1);
  const [reason, setReason] = React.useState<Reason | "">("");
  const [outcome, setOutcome] = React.useState<Outcome | null>(null);
  const [responsible, setResponsible] = React.useState("");
  const [approver, setApprover] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [tries, setTries] = React.useState(PIN_TRIES);
  const [message, setMessage] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  if (!target) return null;
  const lines = target.kind === "line" ? [{ line: target.line, qty: count }] : ORDER.lines.filter((l) => left[l.id] > 0).map((l) => ({ line: l, qty: left[l.id] }));
  const cost = cents(lines.reduce((s, x) => s + x.line.portionCost * x.qty, 0));
  const lockedOut = tries === 0;
  const clear = () => setMessage(null);

  async function confirm() {
    if (!reason) return setMessage(t("approval.needReason"));
    if (!outcome) return setMessage(t("waste.dialog.needOutcome"));
    if (outcome === "cooked" && !responsible) return setMessage(t("waste.dialog.needResponsible"));
    if (!approver.trim()) return setMessage(t("approval.needApprover"));
    if (pin.length < 4) return setMessage(t("approval.needPin"));
    setBusy(true);
    await new Promise((r) => setTimeout(r, 500));
    setBusy(false);
    // the demo manager; the real check is the server's, as in every manager approval
    if (approver.trim() !== DEMO_APPROVER.username || pin !== DEMO_APPROVER.pin) {
      const remaining = tries - 1;
      setTries(remaining);
      setPin("");
      return setMessage(remaining ? t("approval.wrongPin", { left: remaining }) : t("approval.lockedOut"));
    }
    onDone(lines, outcome, reason, outcome === "cooked" ? responsible : null, DEMO_APPROVER.name);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{target.kind === "line" ? t("waste.dialog.title", { item: pick(target.line.name, language) }) : t("waste.dialog.titleAll", { number: ORDER.number })}</DialogTitle>
          <DialogDescription>{t("waste.dialog.desc")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* how many, only for a line with more than one left */}
          {target.kind === "line" && max > 1 ? (
            <div className="flex items-center justify-between gap-3">
              <Label id="waste-count">{t("waste.dialog.howMany")}</Label>
              <div role="group" aria-labelledby="waste-count" className="flex items-center gap-2">
                <Button variant="outline" size="icon" className={touch.control} aria-label={t("kitchen.cant.fewer")} disabled={count <= 1} onClick={() => setCount((n) => n - 1)}>
                  <Minus />
                </Button>
                <span className="min-w-16 text-center text-sm font-semibold" aria-live="polite">
                  {t("kitchen.cant.countOf", { n: count, qty: max })}
                </span>
                <Button variant="outline" size="icon" className={touch.control} aria-label={t("kitchen.cant.more")} disabled={count >= max} onClick={() => setCount((n) => n + 1)}>
                  <Plus />
                </Button>
              </div>
            </div>
          ) : null}
          {target.kind === "order" ? (
            <ul className="space-y-1 rounded-xl border border-border/70 p-3 text-sm">
              {lines.map((x) => (
                <li key={x.line.id}>
                  {x.qty} × {pick(x.line.name, language)}
                </li>
              ))}
            </ul>
          ) : null}

          {/* POS-10.1: the reason first, from the same list as every manager approval */}
          <div className="space-y-1.5">
            <Label htmlFor="waste-reason">{t("approval.reason")}</Label>
            <Select
              value={reason}
              onValueChange={(v) => {
                setReason(v as Reason);
                clear();
              }}
            >
              <SelectTrigger id="waste-reason" className={`${touch.comfortable} data-[size=default]:h-12`}>
                <SelectValue placeholder={t("approval.reasonPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {t(`approval.reason.${r}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* POS-10.1: then two clear choices */}
          <div className="space-y-1.5">
            <p className="text-sm font-medium">{t("waste.dialog.outcome")}</p>
            <div role="radiogroup" aria-label={t("waste.dialog.outcome")} className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["notCooked", Undo2],
                  ["cooked", ChefHat],
                ] as const
              ).map(([id, Icon]) => (
                <Button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={outcome === id}
                  variant={outcome === id ? "default" : "outline"}
                  className={cn(touch.comfortable, "h-auto min-h-12 justify-start py-3 text-start whitespace-normal")}
                  onClick={() => {
                    setOutcome(id);
                    clear();
                  }}
                >
                  <Icon className="mt-0.5 self-start" />
                  <span>
                    <span className="block font-semibold">{t(`waste.outcome.${id}`)}</span>
                    <span className="block text-xs font-normal opacity-80">{id === "cooked" ? t("waste.outcome.cookedDesc", { amount: money(cost) }) : t("waste.outcome.notCookedDesc")}</span>
                  </span>
                </Button>
              ))}
            </div>
          </div>

          {/* POS-10.2: a cooked cancellation names who is responsible */}
          {outcome === "cooked" ? (
            <div className="space-y-1.5">
              <Label htmlFor="waste-person">{t("waste.dialog.responsible")}</Label>
              <Select
                value={responsible}
                onValueChange={(v) => {
                  setResponsible(v);
                  clear();
                }}
              >
                <SelectTrigger id="waste-person" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue placeholder={t("waste.dialog.responsiblePick")} />
                </SelectTrigger>
                <SelectContent>
                  {STAFF.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {/* both need a manager: the same fields as every manager approval */}
          <fieldset className="space-y-3 rounded-xl border border-border/70 p-3" disabled={lockedOut}>
            <legend className="px-1 text-sm font-medium">{t("waste.dialog.manager")}</legend>
            <div className="space-y-1.5">
              <Label htmlFor="waste-approver">{t("approval.approver")}</Label>
              <Input
                id="waste-approver"
                dir="ltr"
                autoComplete="off"
                className={touch.comfortable}
                value={approver}
                onChange={(e) => {
                  setApprover(e.target.value);
                  clear();
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("approval.pin")}</Label>
              <div className="flex">
                <div dir="ltr">
                  <InputOTP
                    maxLength={4}
                    inputMode="numeric"
                    value={pin}
                    onChange={(v) => {
                      setPin(v);
                      clear();
                    }}
                    aria-label={t("approval.pin")}
                  >
                    <InputOTPGroup>
                      {[0, 1, 2, 3].map((i) => (
                        <InputOTPSlot key={i} index={i} aria-invalid={Boolean(message)} className="size-11 text-base [-webkit-text-security:disc]" />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{t("approval.hint")}</p>
            </div>
          </fieldset>

          {message ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {message}
            </p>
          ) : null}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.comfortable}>
              {t("common.cancel")}
            </Button>
          </DialogClose>
          <Button variant="destructive" className={touch.comfortable} loading={busy} loadingText={t("waste.dialog.confirm")} disabled={lockedOut} onClick={confirm}>
            {t("waste.dialog.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CancelScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const state = useScreenState();
  const [left, setLeft] = React.useState<Record<string, number>>(() => Object.fromEntries(ORDER.lines.map((l) => [l.id, l.qty])));
  const [done, setDone] = React.useState<Record<string, Cancelled[]>>({});
  const [target, setTarget] = React.useState<Target | null>(null);
  const [opened, setOpened] = React.useState(0);

  if (state === "loading") return <StateView state="loading" errorTitle="" loading={<Skeleton className="h-64 w-full rounded-xl" />} />;
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("waste.cancel.errorTitle")} />;
  if (state === "empty") return <EmptyState className="rounded-xl border bg-card p-10" icon={Utensils} title={t("waste.cancel.emptyTitle")} description={t("waste.cancel.emptyDesc")} />;

  const open = (next: Target) => {
    setOpened((n) => n + 1);
    setTarget(next);
  };
  const anyLeft = ORDER.lines.some((l) => left[l.id] > 0);
  const where = ORDER.table ? t("payment.receipts.whereTable", { table: ORDER.table, number: ORDER.number }) : t("payment.receipts.whereTakeaway", { number: ORDER.number });

  function finish(cancelled: { line: SentLine; qty: number }[], outcome: Outcome, reason: Reason, responsible: string | null, approver: string) {
    setLeft((l) => ({ ...l, ...Object.fromEntries(cancelled.map((x) => [x.line.id, l[x.line.id] - x.qty])) }));
    setDone((d) => ({ ...d, ...Object.fromEntries(cancelled.map((x) => [x.line.id, [...(d[x.line.id] ?? []), { qty: x.qty, outcome }]])) }));
    const atUtc = new Date().toISOString();
    cancelled.forEach((x, i) =>
      addCancellation({
        id: `c-${Date.now()}-${i}`,
        atUtc,
        orderNumber: ORDER.number,
        item: x.line.name,
        qty: x.qty,
        reason,
        outcome,
        responsible,
        approver,
        cost: outcome === "cooked" ? cents(x.line.portionCost * x.qty) : 0,
      }),
    );
    const cost = cents(cancelled.reduce((s, x) => s + x.line.portionCost * x.qty, 0));
    const whole = target?.kind === "order";
    const one = cancelled[0];
    if (outcome === "notCooked") notify.success(whole ? t("waste.done.orderNotCooked", { number: ORDER.number }) : t("waste.done.notCooked", { qty: one.qty, item: pick(one.line.name, language) }));
    else
      notify.success(
        whole
          ? t("waste.done.orderCooked", { number: ORDER.number, amount: money(cost), name: responsible ?? "" })
          : t("waste.done.cooked", { qty: one.qty, item: pick(one.line.name, language), amount: money(cost), name: responsible ?? "" }),
      );
    setTarget(null);
  }

  return (
    <div className="space-y-3 rounded-xl border border-border/70 bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{where}</p>
          <p className="text-xs text-muted-foreground">{t("waste.cancel.sentAt", { n: ORDER.minutesAgo })}</p>
        </div>
        {anyLeft ? (
          <Button variant="outline" className={cn("text-destructive", touch.comfortable)} onClick={() => open({ kind: "order" })}>
            <XCircle /> {t("waste.cancel.all")}
          </Button>
        ) : (
          <Badge variant="secondary">{t("waste.cancel.allCancelled")}</Badge>
        )}
      </div>
      <ul className="space-y-2">
        {ORDER.lines.map((l) => (
          <li key={l.id} className="space-y-1.5 rounded-lg border border-border/60 px-3 py-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className={cn("min-w-0 flex-1 text-sm", left[l.id] === 0 && "text-muted-foreground line-through")}>
                {left[l.id] || l.qty} × {pick(l.name, language)}
              </span>
              {left[l.id] > 0 ? (
                <Button size="sm" variant="outline" className={cn("text-destructive", touch.control)} onClick={() => open({ kind: "line", line: l })}>
                  {t("waste.cancel.line")}
                </Button>
              ) : null}
            </div>
            {(done[l.id] ?? []).length ? (
              <div className="flex flex-wrap gap-1.5">
                {done[l.id].map((c, i) => (
                  <Badge key={i} variant={c.outcome === "cooked" ? "warning" : "secondary"}>
                    {t("waste.cancel.done", { n: c.qty, outcome: t(`waste.outcome.${c.outcome}`) })}
                  </Badge>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {/* a fresh dialog for every cancel, so nothing typed for one carries to the next */}
      <CancelDialog key={opened} target={target} left={left} onClose={() => setTarget(null)} onDone={finish} />
    </div>
  );
}

export default function CancelPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.waste"
      back={{ href: "/preview/waste", label: t("waste.backToHub") }}
      next={{ href: "/preview/waste/report", label: t("waste.report.title") }}
      title={t("waste.cancel.title")}
      subtitle={t("waste.cancel.subtitle")}
      width="max-w-4xl"
    >
      <React.Suspense>
        <CancelScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
