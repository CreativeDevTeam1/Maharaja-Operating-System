"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { BellRing, Check, ClipboardList } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, EmptyState, Input, notify, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { cents, COUNT_THRESHOLD_PCT, DEMO_COUNTED, diffPct, LINKABLE_ITEMS, lineCost, ON_HAND, pick, StateView, stockItem, useQty, useScreenState, type StockUnit } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-9.6 Stock count. The manager starts a full count (every item   */
/* with stock) or a spot check (chosen items); the expected quantity  */
/* is frozen when it starts. Staff enter what they counted, then the  */
/* compare shows each difference in quantity, EGP and %. Differences  */
/* within the threshold are approved by the branch manager; anything  */
/* beyond it needs GM approval and raises an alert. Approved          */
/* differences make the stock match the count. Demo data only.        */
/* ------------------------------------------------------------------ */

type Step = "start" | "sheet" | "compare";
type Scope = "full" | "spot";
type Session = { scope: Scope; startedAt: string; expected: Record<string, number>; counted: Record<string, number> };

/** Every stock item the branch has stock of. */
const WITH_STOCK = LINKABLE_ITEMS.filter((s) => (ON_HAND[s.id] ?? 0) > 0);
const snapshot = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, ON_HAND[id] ?? 0]));

/** The hub opens the compare straight away (?step=compare), or after the GM approved too (?step=approved). */
function demoSession(): Session {
  return { scope: "full", startedAt: new Date(Date.now() - 40 * 60_000).toISOString(), expected: snapshot(WITH_STOCK.map((s) => s.id)), counted: DEMO_COUNTED };
}

function CountScreen() {
  const { t, language } = usePosTranslation();
  const clock = useClock();
  const qty = useQty();
  const state = useScreenState();
  const urlStep = useSearchParams().get("step");
  const [step, setStep] = React.useState<Step>(urlStep === "compare" || urlStep === "approved" ? "compare" : urlStep === "sheet" ? "sheet" : "start");
  const [scope, setScope] = React.useState<Scope | null>(urlStep === "sheet" ? "full" : null);
  const [chosen, setChosen] = React.useState<string[]>([]);
  const [session, setSession] = React.useState<Session | null>(
    urlStep === "compare" || urlStep === "approved" ? demoSession() : urlStep === "sheet" ? { ...demoSession(), startedAt: new Date().toISOString(), counted: {} } : null,
  );
  const [raw, setRaw] = React.useState<Record<string, string>>({});
  const [managerApproved, setManagerApproved] = React.useState(urlStep === "approved");
  const gmApproved = urlStep === "approved";
  const [error, setError] = React.useState<string | null>(null);

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.count.errorTitle")} />;
  if (state === "empty") return <EmptyState className="rounded-xl border bg-card p-10" icon={ClipboardList} title={t("stock.count.emptyTitle")} description={t("stock.count.emptyDesc")} />;

  const name = (id: string) => pick(stockItem(id).name, language);
  const unitOf = (id: string) => stockItem(id).unit;

  /* ------------------------------ 1. start ------------------------------ */
  function start() {
    if (!scope) return setError(t("stock.count.needScope"));
    const ids = scope === "full" ? WITH_STOCK.map((s) => s.id) : chosen;
    if (ids.length === 0) return setError(t("stock.count.needItems"));
    // the expected quantities are frozen now; holds placed during the count don't move them
    setSession({ scope, startedAt: new Date().toISOString(), expected: snapshot(ids), counted: {} });
    setRaw({});
    setError(null);
    setStep("sheet");
  }

  if (step === "start" || !session)
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("stock.count.startTitle")}</CardTitle>
          <CardDescription>{t("stock.count.startDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div role="radiogroup" aria-label={t("stock.count.scope")} className="grid gap-2 sm:grid-cols-2">
            {(["full", "spot"] as Scope[]).map((s) => (
              <Button
                key={s}
                type="button"
                role="radio"
                aria-checked={scope === s}
                variant={scope === s ? "default" : "outline"}
                className={cn("h-auto justify-start py-2.5 text-start whitespace-normal", touch.comfortable)}
                onClick={() => {
                  setScope(s);
                  setError(null);
                }}
              >
                <span>
                  <span className="block font-semibold">{t(`stock.count.scope.${s}`)}</span>
                  <span className="block text-xs font-normal opacity-80">{t(`stock.count.scope.${s}Desc`, { n: WITH_STOCK.length })}</span>
                </span>
              </Button>
            ))}
          </div>

          {scope === "spot" ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t("stock.count.pickItems")}</legend>
              <div className="flex flex-wrap gap-2">
                {WITH_STOCK.map((s) => (
                  <label key={s.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border/70 px-3 text-sm">
                    <Checkbox
                      checked={chosen.includes(s.id)}
                      onCheckedChange={(on) => {
                        setChosen((list) => (on === true ? [...list, s.id] : list.filter((id) => id !== s.id)));
                        setError(null);
                      }}
                    />
                    {pick(s.name, language)}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {error ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}
          <Button className={touch.primary} onClick={start}>
            {t("stock.count.start")}
          </Button>
        </CardContent>
      </Card>
    );

  const ids = Object.keys(session.expected);
  const header = (
    <p className="text-sm text-muted-foreground">
      {t(`stock.count.scope.${session.scope}`)} · {t("stock.count.startedAt", { time: clock(session.startedAt) })} · {t("stock.count.itemCount", { n: ids.length })}
    </p>
  );

  /* ------------------------------ 2. count sheet ------------------------------ */
  function finish() {
    const left = ids.filter((id) => !/^\d+(\.\d{1,3})?$/.test((raw[id] ?? "").trim()));
    if (left.length) return setError(t("stock.count.needAll", { n: left.length }));
    setSession((s) => (s ? { ...s, counted: Object.fromEntries(ids.map((id) => [id, Number(raw[id].trim())])) } : s));
    setError(null);
    setStep("compare");
  }

  if (step === "sheet")
    return (
      <div className="space-y-3">
        {header}
        <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{t("stock.count.frozenNote")}</p>
        <ul className="divide-y divide-border/60 rounded-xl border border-border/70 bg-card">
          {ids.map((id) => (
            <li key={id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <label htmlFor={`count-${id}`} className="min-w-0 flex-1 text-sm font-medium">
                {name(id)}
              </label>
              <div className="flex items-center gap-2">
                <Input
                  id={`count-${id}`}
                  dir="ltr"
                  inputMode="decimal"
                  placeholder="0"
                  className={cn("w-32", touch.comfortable)}
                  value={raw[id] ?? ""}
                  onChange={(e) => {
                    setRaw((r) => ({ ...r, [id]: e.target.value }));
                    setError(null);
                  }}
                />
                {/* the stock item's own unit, never a fixed "g" */}
                <span className="w-10 shrink-0 text-sm text-muted-foreground">{t(`stock.unit.${unitOf(id)}`)}</span>
              </div>
            </li>
          ))}
        </ul>
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button className={touch.primary} onClick={finish}>
          {t("stock.count.finish")}
        </Button>
      </div>
    );

  /* ------------------------------ 3. compare and approve ------------------------------ */
  const rows = ids.map((id) => {
    const expected = session.expected[id];
    const counted = session.counted[id];
    const diff = counted - expected;
    const pct = diffPct(expected, counted);
    return { id, expected, counted, diff, pct, value: cents(lineCost(id, diff)), over: Math.abs(pct) > COUNT_THRESHOLD_PCT };
  });
  const total = cents(rows.reduce((s, r) => s + r.value, 0));
  const within = rows.filter((r) => r.diff !== 0 && !r.over);
  const over = rows.filter((r) => r.over);
  // a signed number keeps its sign on the right side in Arabic too: only the number is left to right
  const num = (n: number, digits = 3) => new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(n);
  const signedQty = (n: number, unit: StockUnit) => (
    <>
      <bdi dir="ltr">{num(n)}</bdi> {t(`stock.unit.${unit}`)}
    </>
  );
  const signedMoney = (n: number) =>
    new Intl.NumberFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-EG", { style: "currency", currency: "EGP", signDisplay: "exceptZero" }).format(n);

  function approve() {
    setManagerApproved(true);
    notify.success(t("stock.count.approvedToast", { n: within.length }));
  }

  function status(r: (typeof rows)[number]) {
    if (r.diff === 0) return <Badge variant="secondary">{t("stock.count.match")}</Badge>;
    if (r.over) return gmApproved ? <Badge variant="success">{t("stock.count.gmApproved")}</Badge> : <Badge variant="warning">{t("stock.count.waitingGm")}</Badge>;
    return managerApproved ? <Badge variant="success">{t("stock.count.approved")}</Badge> : <Badge variant="secondary">{t("stock.count.withinLimit")}</Badge>;
  }

  return (
    <div className="space-y-3">
      {header}
      {/* beyond the threshold: the GM approves, and an alert went out when the count was finished */}
      {over.length && !gmApproved ? (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/[0.08] px-4 py-3 text-sm">
          <BellRing className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{t("stock.count.overAlert", { n: over.length, pct: COUNT_THRESHOLD_PCT })}</p>
        </div>
      ) : null}

      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className={cn("space-y-2 rounded-xl border bg-card px-4 py-3", r.over && !gmApproved ? "border-warning/40" : "border-border/70")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">{name(r.id)}</p>
              {status(r)}
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-muted-foreground">{t("stock.count.expected")}</dt>
                <dd>{qty(r.expected, unitOf(r.id))}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("stock.count.counted")}</dt>
                <dd>{qty(r.counted, unitOf(r.id))}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("stock.count.diff")}</dt>
                <dd className={cn(r.diff < 0 && "text-destructive", r.diff > 0 && "text-success-foreground")}>
                  {signedQty(r.diff, unitOf(r.id))} · <bdi dir="ltr">{num(r.pct, 1)}%</bdi>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("stock.count.value")}</dt>
                <dd className={cn(r.value < 0 && "text-destructive", r.value > 0 && "text-success-foreground")}>{signedMoney(r.value)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
        <p className="text-sm font-semibold">
          {t("stock.count.total")}{" "}
          <span className={cn(total < 0 && "text-destructive", total > 0 && "text-success-foreground")}>{signedMoney(total)}</span>
        </p>
        {within.length && !managerApproved ? (
          <Button className={touch.comfortable} onClick={approve}>
            <Check /> {t("stock.count.approve", { n: within.length })}
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">{gmApproved ? t("stock.count.doneNote") : t("stock.count.bookNote")}</p>
    </div>
  );
}

/** A fresh screen for each design state and step, so switching never carries a session over. */
function CountByState() {
  const state = useScreenState();
  const step = useSearchParams().get("step");
  return <CountScreen key={`${state}-${step}`} />;
}

export default function CountPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.stock"
      back={{ href: "/preview/stock", label: t("stock.backToHub") }}
      next={{ href: "/preview/stock/losses", label: t("stock.losses.title") }}
      title={t("stock.count.title")}
      subtitle={t("stock.count.subtitle", { pct: COUNT_THRESHOLD_PCT })}
      width="max-w-4xl"
    >
      <React.Suspense>
        <CountByState />
      </React.Suspense>
    </PreviewPage>
  );
}
