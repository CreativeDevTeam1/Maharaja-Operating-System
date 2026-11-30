"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { BellRing, Check, ClipboardList } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, EmptyState, Input, notify, Skeleton } from "@maharaja/ui";
import { ApiError } from "@maharaja/api/errors";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { attempt, useBranchQuery } from "@/app/admin/admin-query";
import { can, usePosCan } from "@/lib/auth";
import { stockApi, type CountLine, type CountLineStatus, type CountScope, type CountSession } from "@/lib/stock-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { unitLabel, useGate, useName, useSkuQty } from "../_live";

/* ------------------------------------------------------------------ */
/* POS-9.6 Stock count, against stockApi. The manager starts a full   */
/* count (every item with stock) or a spot check (chosen items); the  */
/* expected quantity is frozen when it starts. Staff enter what they  */
/* counted, then the compare shows each difference in quantity, EGP  */
/* and %. Differences within the threshold are approved by the branch */
/* manager; anything beyond it needs head office approval and raises  */
/* an alert. The hub's ?step= links walk a full count to each step.   */
/* ------------------------------------------------------------------ */

const loadCount = async () => {
  const [session, balances] = await Promise.all([stockApi.getCurrentCount(), stockApi.listBalances()]);
  return { session, items: balances.filter((b) => b.onHand > 0) };
};

const STATUS: Record<CountLineStatus, { key: string; variant: "secondary" | "success" | "warning" }> = {
  Match: { key: "stock.count.match", variant: "secondary" },
  WithinLimit: { key: "stock.count.withinLimit", variant: "secondary" },
  Approved: { key: "stock.count.approved", variant: "success" },
  WaitingHeadOffice: { key: "stock.count.waitingGm", variant: "warning" },
  HeadOfficeApproved: { key: "stock.count.gmApproved", variant: "success" },
};

/** The hub's demo counts: the second item short by about 3% (over the threshold), the first by about 1%. */
const demoCounted = (s: CountSession) =>
  Object.fromEntries(s.lines.map((l, i) => [l.skuId, i === 1 ? Math.round(l.expected * 0.967) : i === 0 ? Math.round(l.expected * 0.99) : l.expected]));

function CountScreen() {
  const { t, language } = usePosTranslation();
  const clock = useClock();
  const qty = useSkuQty();
  const name = useName();
  const step = useSearchParams().get("step");
  const query = useBranchQuery(loadCount);
  const canCount = usePosCan(can("stock.count"));
  const canApprove = usePosCan(can("stock.count.approve"));
  const [scope, setScope] = React.useState<CountScope | null>(null);
  const [chosen, setChosen] = React.useState<string[]>([]);
  const [raw, setRaw] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const walked = React.useRef(false);
  const { view, empty } = useGate({
    query,
    allowed: canCount,
    errorTitle: t("stock.count.errorTitle"),
    loading: Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />),
  });

  const data = query.data;
  const setSession = (session: CountSession) => data && query.setData({ ...data, session });

  // the hub's ?step= links: start (and finish, and approve) a full count so the client sees that step
  React.useEffect(() => {
    // a new count every time, so a step link never shows the count another link left behind
    if (!step || !data || walked.current) return;
    walked.current = true;
    (async () => {
      let s = await stockApi.startCount("Full");
      if (step === "compare" || step === "approved") s = await stockApi.finishCount(s.id, demoCounted(s));
      if (step === "approved") s = await stockApi.approveCount(s.id);
      setSession(s);
    })().catch(() => undefined);
    // setSession reads the current data; this walks once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, data]);

  if (view) return view;
  if (empty || !data || data.items.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={ClipboardList} title={t("stock.count.emptyTitle")} description={t("stock.count.emptyDesc")} />;
  // head office approves in the factory app; ?step=approved shows what the screen looks like after it did
  const session = data.session && step === "approved" ? { ...data.session, lines: data.session.lines.map((l): CountLine => (l.status === "WaitingHeadOffice" ? { ...l, status: "HeadOfficeApproved" } : l)) } : data.session;

  /* ------------------------------ 1. start ------------------------------ */
  async function start() {
    if (!scope) return setError(t("stock.count.needScope"));
    if (scope === "Spot" && chosen.length === 0) return setError(t("stock.count.needItems"));
    setBusy(true);
    const result = await attempt(() => stockApi.startCount(scope, chosen));
    setBusy(false);
    if (!result.ok) return;
    setRaw({});
    setError(null);
    setSession(result.value);
  }

  if (!session)
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("stock.count.startTitle")}</CardTitle>
          <CardDescription>{t("stock.count.startDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div role="radiogroup" aria-label={t("stock.count.scope")} className="grid gap-2 sm:grid-cols-2">
            {(["Full", "Spot"] as CountScope[]).map((s) => (
              <Button
                key={s}
                type="button"
                role="radio"
                aria-checked={scope === s}
                variant={scope === s ? "default" : "outline"}
                className={cn(touch.comfortable, "h-auto min-h-12 justify-start py-2.5 text-start whitespace-normal")}
                onClick={() => {
                  setScope(s);
                  setError(null);
                }}
              >
                <span>
                  <span className="block font-semibold">{t(`stock.count.scope.${s === "Full" ? "full" : "spot"}`)}</span>
                  <span className="block text-xs font-normal opacity-80">{t(`stock.count.scope.${s === "Full" ? "fullDesc" : "spotDesc"}`, { n: data.items.length })}</span>
                </span>
              </Button>
            ))}
          </div>

          {scope === "Spot" ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t("stock.count.pickItems")}</legend>
              <div className="flex flex-wrap gap-2">
                {data.items.map((s) => (
                  <label key={s.skuId} className="flex min-h-11 items-center gap-2 rounded-lg border border-border/70 px-3 text-sm">
                    <Checkbox
                      checked={chosen.includes(s.skuId)}
                      onCheckedChange={(on) => {
                        setChosen((list) => (on === true ? [...list, s.skuId] : list.filter((id) => id !== s.skuId)));
                        setError(null);
                      }}
                    />
                    {name(s)}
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
          <Button className={touch.primary} loading={busy} onClick={start}>
            {t("stock.count.start")}
          </Button>
        </CardContent>
      </Card>
    );

  const header = (
    <p className="text-sm text-muted-foreground">
      {t(`stock.count.scope.${session.scope === "Full" ? "full" : "spot"}`)} · {t("stock.count.startedAt", { time: clock(session.startedAtUtc) })} · {t("stock.count.itemCount", { n: session.lines.length })}
    </p>
  );
  const unit = (l: CountLine) => unitLabel(l, language);

  /* ------------------------------ 2. count sheet ------------------------------ */
  async function finish() {
    if (!session) return;
    const left = session.lines.filter((l) => !/^\d+(\.\d{1,3})?$/.test((raw[l.skuId] ?? "").trim()));
    if (left.length) return setError(t("stock.count.needAll", { n: left.length }));
    setBusy(true);
    try {
      setSession(await stockApi.finishCount(session.id, Object.fromEntries(session.lines.map((l) => [l.skuId, Number(raw[l.skuId].trim())]))));
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.code === "COUNT_NOT_COMPLETE") setError(t("stock.count.needAll", { n: ((e.details as { missing?: string[] })?.missing ?? []).length }));
      else setError(e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setBusy(false);
    }
  }

  if (!session.finishedAtUtc)
    return (
      <div className="space-y-3">
        {header}
        <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{t("stock.count.frozenNote")}</p>
        <ul className="divide-y divide-border/60 rounded-xl border border-border/70 bg-card">
          {session.lines.map((l) => (
            <li key={l.skuId} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <label htmlFor={`count-${l.skuId}`} className="min-w-0 flex-1 text-sm font-medium">
                {name(l)}
              </label>
              <div className="flex items-center gap-2">
                <Input
                  id={`count-${l.skuId}`}
                  dir="ltr"
                  inputMode="decimal"
                  placeholder="0"
                  className={cn("w-32", touch.comfortable)}
                  value={raw[l.skuId] ?? ""}
                  onChange={(e) => {
                    setRaw((r) => ({ ...r, [l.skuId]: e.target.value }));
                    setError(null);
                  }}
                />
                {/* the stock item's own unit, never a fixed "g" */}
                <span className="w-10 shrink-0 text-sm text-muted-foreground">{unit(l)}</span>
              </div>
            </li>
          ))}
        </ul>
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button className={touch.primary} loading={busy} onClick={finish}>
          {t("stock.count.finish")}
        </Button>
      </div>
    );

  /* ------------------------------ 3. compare and approve ------------------------------ */
  // a signed number keeps its sign on the right side in Arabic too: only the number is left to right
  const num = (n: number, digits = 3) => new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(n);
  const signedMoney = (n: number) =>
    new Intl.NumberFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-EG", { style: "currency", currency: "EGP", signDisplay: "exceptZero" }).format(n);
  const within = session.lines.filter((l) => l.status === "WithinLimit");
  const over = session.lines.filter((l) => l.status === "WaitingHeadOffice");
  const done = within.length === 0 && over.length === 0;

  async function approve() {
    if (!session) return;
    setBusy(true);
    const result = await attempt(() => stockApi.approveCount(session.id));
    setBusy(false);
    if (!result.ok) return;
    setSession(result.value);
    notify.success(t("stock.count.approvedToast", { n: within.length }));
  }

  return (
    <div className="space-y-3">
      {header}
      {/* beyond the threshold: head office approves, and an alert went out when the count was finished */}
      {over.length ? (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/[0.08] px-4 py-3 text-sm">
          <BellRing className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{t("stock.count.overAlert", { n: over.length, pct: session.thresholdPercent })}</p>
        </div>
      ) : null}

      <ul className="space-y-2">
        {session.lines.map((l) => (
          <li key={l.skuId} className={cn("space-y-2 rounded-xl border bg-card px-4 py-3", l.status === "WaitingHeadOffice" ? "border-warning/40" : "border-border/70")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">{name(l)}</p>
              <Badge variant={STATUS[l.status].variant}>{t(STATUS[l.status].key)}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-muted-foreground">{t("stock.count.expected")}</dt>
                <dd>{qty(l.expected, l)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("stock.count.counted")}</dt>
                <dd>{qty(l.counted ?? 0, l)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("stock.count.diff")}</dt>
                <dd className={cn(l.difference < 0 && "text-destructive", l.difference > 0 && "text-success-foreground")}>
                  <bdi dir="ltr">{num(l.difference)}</bdi> {unit(l)} · <bdi dir="ltr">{num(l.differencePercent, 1)}%</bdi>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("stock.count.value")}</dt>
                <dd className={cn(l.differenceValue < 0 && "text-destructive", l.differenceValue > 0 && "text-success-foreground")}>{signedMoney(l.differenceValue)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
        <p className="text-sm font-semibold">
          {t("stock.count.total")} <span className={cn(session.totalValue < 0 && "text-destructive", session.totalValue > 0 && "text-success-foreground")}>{signedMoney(session.totalValue)}</span>
        </p>
        {within.length && canApprove ? (
          <Button className={touch.comfortable} loading={busy} loadingText={t("stock.count.approve", { n: within.length })} onClick={approve}>
            <Check /> {t("stock.count.approve", { n: within.length })}
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">{done ? t("stock.count.doneNote") : t("stock.count.bookNote")}</p>
      {/* once the branch manager's part is done, the next count can start; head office approves the rest on its own */}
      {within.length === 0 ? (
        <Button variant="outline" className={touch.comfortable} onClick={() => data && query.setData({ ...data, session: null })}>
          {t("stock.count.new")}
        </Button>
      ) : null}
    </div>
  );
}

/** A fresh screen for each design state and step, so switching never carries a session over. */
function CountByState() {
  const params = useSearchParams();
  return <CountScreen key={`${params.get("state")}-${params.get("step")}`} />;
}

export default function CountPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.stock"
      back={{ href: "/preview/stock", label: t("stock.backToHub") }}
      next={{ href: "/preview/stock/losses", label: t("stock.losses.title") }}
      title={t("stock.count.title")}
      subtitle={t("stock.count.subtitle", { pct: 2 })}
      width="max-w-4xl"
    >
      <React.Suspense>
        <CountByState />
      </React.Suspense>
    </PreviewPage>
  );
}
