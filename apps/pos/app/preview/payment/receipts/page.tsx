"use client";

import * as React from "react";
import { Ban, ChevronRight, Printer, ReceiptText, Search } from "lucide-react";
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
  ErrorState,
  Input,
  Label,
  notify,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Skeleton,
  Textarea,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { paymentApi, type Receipt as ReceiptRecord } from "@/lib/payment-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { Receipt, useClock, useMoney } from "../_parts";
import { TaxStatusIcon, TaxStatusLegend, type TaxStatus } from "../../tax/_parts";

/* ------------------------------------------------------------------ */
/* POS-6.5 Cancelled receipts. Today's receipts on this shift; a       */
/* receipt can be reprinted, or cancelled with a reason (no PIN). A    */
/* cancelled receipt stays in the list, marked in red, with who, when */
/* and why. Data from paymentApi (mock until the E6 endpoints exist).  */
/* ------------------------------------------------------------------ */

const REPRINT_REASONS = ["guestAsked", "paperJam", "lost"] as const;
const REASONS = ["wrongItems", "wrongMethod", "complaint", "duplicate", "other"] as const;
type Filter = "all" | "paid" | "cancelled";

function ReceiptsScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const clock = useClock();
  /** undefined while loading. */
  const [receipts, setReceipts] = React.useState<ReceiptRecord[] | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<Filter>("all");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState(false);
  const [reason, setReason] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [reprinting, setReprinting] = React.useState(false);
  const [reprintReason, setReprintReason] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(() => {
    setLoadError(false);
    setReceipts(undefined);
    paymentApi.listReceipts().then(setReceipts, () => setLoadError(true));
  }, []);
  React.useEffect(load, [load]);

  const countLabel = (n: number) => t(`payment.count.receipts.${new Intl.PluralRules(language).select(n)}`, { n });
  const where = (r: ReceiptRecord) =>
    r.channel === "DineIn" ? t("payment.receipts.whereTable", { table: r.table ?? "", number: r.orderNumber }) : t(`payment.receipts.where${r.channel}`, { number: r.orderNumber });
  const methods = (r: ReceiptRecord) => [...new Set(r.payments.map((p) => t(`payment.method.${p.method.toLowerCase()}`)))].join(" + ");
  const failed = (e: unknown) => (e instanceof Error && e.message ? e.message : t("state.errorDesc"));

  if (loadError) return <ErrorState className="rounded-xl border bg-card p-10" title={t("payment.receipts.errorTitle")} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={load} />;
  if (!receipts) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label={t("state.loadingLabel")}>
        <Skeleton className="h-12 w-full rounded-xl" />
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }
  if (receipts.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={ReceiptText} title={t("payment.receipts.emptyTitle")} description={t("payment.receipts.emptyDesc")} />;

  const q = query.trim().toLowerCase();
  const shown = receipts
    .filter((r) => (filter === "all" ? true : filter === "cancelled" ? r.status === "Cancelled" : r.status === "Paid"))
    .filter((r) => !q || [r.receiptNumber, r.taxInvoiceNumber, where(r)].some((v) => v.toLowerCase().includes(q)));
  const open = receipts.find((r) => r.id === openId) ?? null;

  function startCancel() {
    setReason(null);
    setNote("");
    setError(null);
    setCancelling(true);
  }

  async function confirmCancel() {
    if (!open) return;
    if (!reason) return setError(t("payment.receipts.needReason"));
    if (reason === "other" && !note.trim()) return setError(t("payment.receipts.needNote"));
    setBusy(true);
    try {
      const cancelled = await paymentApi.cancelReceipt(open.id, { reason, note: note.trim() || undefined });
      setReceipts((all) => all?.map((r) => (r.id === cancelled.id ? cancelled : r)));
      setCancelling(false);
      notify.success(t("payment.receipts.cancelledToast", { number: open.receiptNumber }));
    } catch (e) {
      setError(failed(e));
    } finally {
      setBusy(false);
    }
  }

  async function reprint() {
    if (!open || !reprintReason) return;
    setBusy(true);
    try {
      await paymentApi.reprintReceipt(open.id, reprintReason);
      setReprinting(false);
      notify.success(t("payment.receipts.reprinted", { number: open.receiptNumber, reason: t(`payment.receiptPage.reason.${reprintReason}`) }));
    } catch (e) {
      notify.error(failed(e));
    } finally {
      setBusy(false);
    }
  }

  /** What has to be given back, method by method, said plainly. */
  const refundLines = (r: ReceiptRecord) =>
    r.payments.map((p) => t(`payment.receipts.refund.${p.method.toLowerCase()}`, { amount: money(p.amount), ref: p.reference ?? "" }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-60">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t("payment.receipts.search")}
            placeholder={t("payment.receipts.search")}
            className={cn("ps-9", touch.comfortable)}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div role="radiogroup" aria-label={t("payment.receipts.filter")} className="flex gap-2">
          {(["all", "paid", "cancelled"] as Filter[]).map((f) => (
            <Button key={f} role="radio" aria-checked={filter === f} variant={filter === f ? "default" : "outline"} className={touch.comfortable} onClick={() => setFilter(f)}>
              {t(`payment.receipts.filter.${f}`)}
            </Button>
          ))}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("payment.receipts.summary", { receipts: countLabel(shown.length) })}</p>

      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("payment.receipts.noMatch")}</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((r) => {
            const cancelled = r.status === "Cancelled";
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(r.id)}
                  className={cn(
                    "flex min-h-16 w-full items-center gap-3 rounded-xl border bg-card px-4 py-3 text-start transition-colors hover:border-primary",
                    cancelled ? "border-destructive/40 bg-destructive/[0.03]" : "border-border/70",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <span dir="ltr">{r.receiptNumber}</span>
                      {/* POS-8.1: where the receipt is with the tax authority, the cashier's only sign of tax */}
                      <TaxStatusIcon status={r.taxStatus.toLowerCase() as TaxStatus} />
                      {cancelled ? <Badge variant="destructive">{t("payment.receipts.cancelledBadge")}</Badge> : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      <span dir="ltr">{clock(r.issuedAtUtc)}</span> · {where(r)} · {methods(r)}
                    </p>
                  </div>
                  <span className={cn("text-sm font-bold", cancelled && "text-muted-foreground line-through")}>{money(r.totalPaid)}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {/* what each icon means, said once under the list */}
      {shown.length > 0 ? <TaxStatusLegend /> : null}

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent side="end" className="flex w-full flex-col overflow-y-auto sm:max-w-md">
          {open ? (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <span dir="ltr">{open.receiptNumber}</span>
                  {open.cancellation ? <Badge variant="destructive">{t("payment.receipts.cancelledBadge")}</Badge> : null}
                </SheetTitle>
                <SheetDescription>
                  {where(open)} · {money(open.totalPaid)}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6">
                {open.cancellation ? (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/[0.06] p-3 text-sm">
                    <p className="font-semibold text-destructive">{t("payment.receipts.cancelledTitle", { time: clock(open.cancellation.cancelledAtUtc) })}</p>
                    <p>{t("payment.receipts.cancelledReason", { reason: t(`payment.receipts.reason.${open.cancellation.reason}`) })}</p>
                    {open.cancellation.note ? <p>{t("payment.receipts.cancelledNote", { note: open.cancellation.note })}</p> : null}
                    <p className="text-muted-foreground">{t("payment.receipts.cancelledWho", { by: open.cancellation.cancelledByName })}</p>
                  </div>
                ) : null}
                <div className="flex justify-center rounded-xl bg-muted/50 p-3">
                  <Receipt receipt={open} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className={touch.comfortable}
                    onClick={() => {
                      setReprintReason(null);
                      setReprinting(true);
                    }}
                  >
                    <Printer /> {t("payment.receipts.reprint")}
                  </Button>
                  {!open.cancellation ? (
                    <Button variant="destructive" className={touch.comfortable} onClick={startCancel}>
                      <Ban /> {t("payment.receipts.cancel")}
                    </Button>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog open={reprinting} onOpenChange={setReprinting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("payment.receiptPage.reprintTitle", { number: open?.receiptNumber ?? "" })}</DialogTitle>
            <DialogDescription>{t("payment.receiptPage.reprintDesc")}</DialogDescription>
          </DialogHeader>
          <div role="radiogroup" aria-label={t("payment.receiptPage.reasonLabel")} className="grid gap-2">
            {REPRINT_REASONS.map((r) => (
              <Button key={r} role="radio" aria-checked={reprintReason === r} variant={reprintReason === r ? "default" : "outline"} className={`justify-start ${touch.comfortable}`} onClick={() => setReprintReason(r)}>
                {t(`payment.receiptPage.reason.${r}`)}
              </Button>
            ))}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>
                {t("common.cancel")}
              </Button>
            </DialogClose>
            <Button className={touch.control} disabled={!reprintReason} loading={busy} onClick={reprint}>
              <Printer /> {t("payment.receiptPage.reprintConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* cancelling can't be undone: say what happens and ask why */}
      <Dialog open={cancelling} onOpenChange={setCancelling}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {open ? (
            <>
              <DialogHeader>
                <DialogTitle>{t("payment.receipts.cancelTitle", { number: open.receiptNumber })}</DialogTitle>
                <DialogDescription>{t("payment.receipts.cancelDesc")}</DialogDescription>
              </DialogHeader>
              <div className="space-y-1 rounded-xl bg-muted/50 p-3 text-sm">
                <p className="font-semibold">{t("payment.receipts.refundTitle", { amount: money(open.totalPaid) })}</p>
                {refundLines(open).map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
              </div>
              <div role="radiogroup" aria-label={t("payment.receipts.reasonLabel")} className="grid gap-2">
                <Label>{t("payment.receipts.reasonLabel")}</Label>
                {REASONS.map((r) => (
                  <Button
                    key={r}
                    role="radio"
                    aria-checked={reason === r}
                    variant={reason === r ? "default" : "outline"}
                    className={`justify-start ${touch.comfortable}`}
                    onClick={() => {
                      setReason(r);
                      setError(null);
                    }}
                  >
                    {t(`payment.receipts.reason.${r}`)}
                  </Button>
                ))}
              </div>
              {reason ? (
                <div className="space-y-1.5">
                  <Label htmlFor="cancel-note">{t(reason === "other" ? "payment.receipts.noteRequired" : "payment.receipts.noteOptional")}</Label>
                  <Textarea
                    id="cancel-note"
                    rows={2}
                    maxLength={200}
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      setError(null);
                    }}
                  />
                </div>
              ) : null}
              {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" className={touch.control}>
                    {t("payment.receipts.keep")}
                  </Button>
                </DialogClose>
                <Button variant="destructive" className={touch.control} loading={busy} onClick={confirmCancel}>
                  {t("payment.receipts.cancelConfirm")}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ReceiptsPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.payment"
      back={{ href: "/preview/payment", label: t("payment.backToHub") }}
      next={{ href: "/preview/payment/shift", label: t("payment.receipts.toClose") }}
      title={t("payment.receipts.title")}
      subtitle={t("payment.receipts.subtitle")}
      width="max-w-4xl"
    >
      <ReceiptsScreen />
    </PreviewPage>
  );
}
