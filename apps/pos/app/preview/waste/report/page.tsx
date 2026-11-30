"use client";

import * as React from "react";
import { ClipboardX } from "lucide-react";
import { Badge, Button, EmptyState, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock, useMoney } from "../../payment/_parts";
import { cents, pick, REASONS, STAFF, StateView, useCancellations, useScreenState, type Reason } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-10.7 Cancelled and wasted orders report. Filters at the top    */
/* (person, date, reason) and the total cost at the bottom. Not       */
/* cooked costs nothing: its ingredients went back to stock. Demo     */
/* data only, shared with the cancel screen.                          */
/* ------------------------------------------------------------------ */

const PERIODS = { today: 1, week: 7, month: 30 } as const;
type Period = keyof typeof PERIODS;
const ALL = "all";

function ReportScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const clock = useClock();
  const state = useScreenState();
  const records = useCancellations();
  const [period, setPeriod] = React.useState<Period>("week");
  const [person, setPerson] = React.useState(ALL);
  const [reason, setReason] = React.useState<Reason | typeof ALL>(ALL);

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
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("waste.report.errorTitle")} />;

  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (PERIODS[period] - 1));
  const rows =
    state === "empty"
      ? []
      : records
          .filter((r) => Date.parse(r.atUtc) >= since.getTime() && (person === ALL || r.responsible === person) && (reason === ALL || r.reason === reason))
          // newest first
          .sort((a, b) => b.atUtc.localeCompare(a.atUtc));
  const total = cents(rows.reduce((s, r) => s + r.cost, 0));
  const date = (iso: string) => new Date(iso).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-4">
      {/* POS-10.7: the filters at the top */}
      <div className="grid gap-3 rounded-xl border border-border/70 bg-card p-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="report-person">{t("waste.dialog.responsible")}</Label>
          <Select value={person} onValueChange={setPerson}>
            <SelectTrigger id="report-person" className={`${touch.comfortable} data-[size=default]:h-12`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("waste.report.allPeople")}</SelectItem>
              {STAFF.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-medium">{t("stock.losses.period")}</p>
          <div role="radiogroup" aria-label={t("stock.losses.period")} className="flex flex-wrap gap-1.5">
            {(Object.keys(PERIODS) as Period[]).map((p) => (
              <Button key={p} type="button" role="radio" aria-checked={period === p} variant={period === p ? "default" : "outline"} className={touch.control} onClick={() => setPeriod(p)}>
                {t(`stock.losses.period.${p}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="report-reason">{t("approval.reason")}</Label>
          <Select value={reason} onValueChange={(v) => setReason(v as Reason | typeof ALL)}>
            <SelectTrigger id="report-reason" className={`${touch.comfortable} data-[size=default]:h-12`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("waste.report.allReasons")}</SelectItem>
              {REASONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {t(`approval.reason.${r}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState className="rounded-xl border bg-card p-10" icon={ClipboardX} title={t("waste.report.emptyTitle")} description={t("waste.report.emptyDesc")} />
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id} className={cn("space-y-1 rounded-xl border bg-card px-4 py-3", r.outcome === "cooked" ? "border-warning/40" : "border-border/70")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {r.qty} × {pick(r.item, language)} <Badge variant={r.outcome === "cooked" ? "warning" : "secondary"}>{t(`waste.outcome.${r.outcome}`)}</Badge>
                  </p>
                  <p className="text-sm">
                    {t(`approval.reason.${r.reason}`)}
                    {r.responsible ? ` · ${t("waste.report.responsible", { name: r.responsible })}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {date(r.atUtc)} · <span dir="ltr">{clock(r.atUtc)}</span> · {t("stock.branch.refOrder", { ref: r.orderNumber })} · {t("stock.spoil.approvedBy", { name: r.approver })}
                  </p>
                </div>
                <span className={cn("shrink-0 text-sm font-bold", r.cost === 0 && "text-muted-foreground")}>{money(r.cost)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* POS-10.7: the total cost at the bottom; not cooked adds nothing */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
        <span className="text-sm text-muted-foreground">{t("waste.report.count", { n: rows.length })}</span>
        <span className="text-base font-bold">{t("waste.report.total", { amount: money(total) })}</span>
      </div>
    </div>
  );
}

export default function ReportPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage appNameKey="nav.waste" back={{ href: "/preview/waste", label: t("waste.backToHub") }} title={t("waste.report.title")} subtitle={t("waste.report.subtitle")} width="max-w-4xl">
      <React.Suspense>
        <ReportScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
