"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ListChecks, Printer, ReceiptText } from "lucide-react";
import {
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
  EmptyState,
  ErrorState,
  notify,
  Skeleton,
} from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { PreviewPage } from "@/components/preview-page";
import { paymentApi, type Receipt as ReceiptRecord } from "@/lib/payment-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { Receipt, useClock, useMoney, type ReceiptCopy } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-6.3 Receipt and invoice numbering, 6.4 rounding on the receipt. */
/* Shows one receipt (?id=, or the newest on the shift), says what     */
/* each number is for, and reprints as a COPY with a reason. Data from */
/* paymentApi (mock until the E6 endpoints exist).                     */
/* ------------------------------------------------------------------ */

// the same three reasons as a kitchen ticket reprint (E4), so a reprint is explained the same way everywhere
const REPRINT_REASONS = ["guestAsked", "paperJam", "lost"] as const;

function ReceiptScreen() {
  const { t } = usePosTranslation();
  const clock = useClock();
  const money = useMoney();
  const { session } = useSession();
  const id = useSearchParams().get("id");
  /** undefined while loading, null when there is no receipt to show. */
  const [data, setData] = React.useState<ReceiptRecord | null | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);
  const [copy, setCopy] = React.useState<ReceiptCopy | null>(null);
  const [reprinting, setReprinting] = React.useState(false);
  const [reason, setReason] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(() => {
    setLoadError(false);
    setData(undefined);
    (id ? paymentApi.getReceipt(id) : paymentApi.listReceipts().then((list) => list[0] ?? null)).then(setData, () => setLoadError(true));
  }, [id]);
  React.useEffect(load, [load]);

  if (loadError) return <ErrorState className="rounded-xl border bg-card p-10" title={t("payment.receiptPage.errorTitle")} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={load} />;
  if (data === undefined) {
    return (
      <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)]" aria-busy="true" aria-label={t("state.loadingLabel")}>
        <Skeleton className="h-[520px] w-80 rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }
  if (data === null) {
    return (
      <EmptyState
        className="rounded-xl border bg-card p-10"
        icon={ReceiptText}
        title={t("payment.receiptPage.emptyTitle")}
        description={t("payment.receiptPage.emptyDesc")}
        action={
          <Button asChild variant="outline" className={touch.comfortable}>
            <Link href="/preview/payment/receipts">
              <ListChecks /> {t("payment.receiptPage.toList")}
            </Link>
          </Button>
        }
      />
    );
  }
  const shown = data;

  async function reprint() {
    if (!reason) return;
    setBusy(true);
    try {
      const job = await paymentApi.reprintReceipt(shown.id, reason);
      setCopy({ n: job.copyNumber, by: session?.user.name ?? "", time: clock(job.createdAtUtc) });
      setReprinting(false);
      setReason(null);
      notify.success(t("payment.receiptPage.reprinted", { n: job.copyNumber, reason: t(`payment.receiptPage.reason.${reason}`) }));
    } catch (e) {
      notify.error(e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)]">
      <div className="flex justify-center rounded-xl bg-muted/50 p-4">
        <Receipt receipt={shown} copy={copy} />
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>{t("payment.receiptPage.numbersTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {/* POS-6.3: the two numbers, and what each one is for */}
            <div>
              <p className="font-semibold">
                {t("payment.receipt.receiptNo")} · <span dir="ltr">{shown.receiptNumber}</span>
              </p>
              <p className="text-muted-foreground">{t("payment.receiptPage.receiptNoDesc")}</p>
            </div>
            <div>
              <p className="font-semibold">
                {t("payment.receipt.invoiceNo")} · <span dir="ltr">{shown.taxInvoiceNumber}</span>
              </p>
              <p className="text-muted-foreground">{t("payment.receiptPage.invoiceNoDesc")}</p>
            </div>
            {shown.roundingStep > 0 ? (
              <div>
                <p className="font-semibold">{t("payment.receiptPage.roundingTitle")}</p>
                <p className="text-muted-foreground">{t("payment.receiptPage.roundingDesc", { step: money(shown.roundingStep) })}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className={touch.comfortable} onClick={() => setReprinting(true)}>
            <Printer /> {t("payment.receiptPage.reprint")}
          </Button>
          <Button asChild variant="outline" className={touch.comfortable}>
            <Link href="/preview/payment/receipts">
              <ListChecks /> {t("payment.receiptPage.toList")}
            </Link>
          </Button>
          <Button asChild className={touch.comfortable}>
            <Link href="/preview/payment/pay">
              <ReceiptText /> {t("payment.receiptPage.nextBill")}
            </Link>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t("payment.receiptPage.printedOn")}</p>
      </div>

      <Dialog
        open={reprinting}
        onOpenChange={(open) => {
          setReprinting(open);
          if (!open) setReason(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("payment.receiptPage.reprintTitle", { number: shown.receiptNumber })}</DialogTitle>
            <DialogDescription>{t("payment.receiptPage.reprintDesc")}</DialogDescription>
          </DialogHeader>
          <div role="radiogroup" aria-label={t("payment.receiptPage.reasonLabel")} className="grid gap-2">
            {REPRINT_REASONS.map((r) => (
              <Button key={r} role="radio" aria-checked={reason === r} variant={reason === r ? "default" : "outline"} className={`justify-start ${touch.comfortable}`} onClick={() => setReason(r)}>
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
            <Button className={touch.control} disabled={!reason} loading={busy} onClick={reprint}>
              <Printer /> {t("payment.receiptPage.reprintConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ReceiptPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.payment"
      back={{ href: "/preview/payment", label: t("payment.backToHub") }}
      next={{ href: "/preview/payment/receipts", label: t("payment.hub.receipts") }}
      title={t("payment.receiptPage.title")}
      subtitle={t("payment.receiptPage.subtitle")}
      width="max-w-6xl"
    >
      <React.Suspense>
        <ReceiptScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
