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
  notify,
} from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { BILL, decodeReceipt, Receipt, SAMPLE_RECEIPT, type ReceiptData } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-6.3 Receipt and invoice numbering, 6.4 rounding on the receipt. */
/* Shows the receipt the payment screen just took (or a sample), says  */
/* what each number is for, and reprints as a COPY with a reason.      */
/* Demo data only.                                                     */
/* ------------------------------------------------------------------ */

// the same three reasons as a kitchen ticket reprint (E4), so a reprint is explained the same way everywhere
const REPRINT_REASONS = ["guestAsked", "paperJam", "lost"] as const;

function ReceiptScreen() {
  const { t } = usePosTranslation();
  const params = useSearchParams();
  const [data, setData] = React.useState<ReceiptData>(() => decodeReceipt(params.get("r")) ?? SAMPLE_RECEIPT);
  const [reprinting, setReprinting] = React.useState(false);
  const [reason, setReason] = React.useState<string | null>(null);

  function reprint() {
    if (!reason) return;
    const n = (data.copy?.n ?? 0) + 1;
    const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    setData((d) => ({ ...d, copy: { n, by: BILL.cashier, time } }));
    setReprinting(false);
    setReason(null);
    notify.success(t("payment.receiptPage.reprinted", { n, reason: t(`payment.receiptPage.reason.${reason}`) }));
  }

  return (
    <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)]">
      <div className="flex justify-center rounded-xl bg-muted/50 p-4">
        <Receipt data={data} />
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
                {t("payment.receipt.receiptNo")} · <span dir="ltr">{data.receiptNo}</span>
              </p>
              <p className="text-muted-foreground">{t("payment.receiptPage.receiptNoDesc")}</p>
            </div>
            <div>
              <p className="font-semibold">
                {t("payment.receipt.invoiceNo")} · <span dir="ltr">{data.invoiceNo}</span>
              </p>
              <p className="text-muted-foreground">{t("payment.receiptPage.invoiceNoDesc")}</p>
            </div>
            <div>
              <p className="font-semibold">{t("payment.receiptPage.roundingTitle")}</p>
              <p className="text-muted-foreground">{t("payment.receiptPage.roundingDesc")}</p>
            </div>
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
            <DialogTitle>{t("payment.receiptPage.reprintTitle", { number: data.receiptNo })}</DialogTitle>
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
            <Button className={touch.control} disabled={!reason} onClick={reprint}>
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
      emptyIcon={ReceiptText}
      emptyTitle={t("payment.receiptPage.emptyTitle")}
      emptyDesc={t("payment.receiptPage.emptyDesc")}
      width="max-w-6xl"
    >
      <React.Suspense>
        <ReceiptScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
