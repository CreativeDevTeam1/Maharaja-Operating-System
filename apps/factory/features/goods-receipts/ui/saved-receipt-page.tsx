"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Boxes,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Hash,
  History,
  PackageCheck,
  Plus,
  Printer,
  ReceiptText,
  TrendingUp,
  Trash2,
} from "lucide-react";
import {
  Button,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  ConfirmDialog,
  DataTableScroll,
  Metric,
  MetricGrid,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
} from "@/components";
import { shortId, useFactoryTranslation } from "../../../lib";
import { attachmentsApi } from "../../../lib/api";
import { useSavedReceiptDetail } from "../application/use-saved-receipt";
import { formatMoney, formatQuantity } from "../domain/formatting";

type AttachmentPreview = {
  status: "none" | "loading" | "ready" | "error";
  url: string | null;
};

const EMPTY_PREVIEW: AttachmentPreview = { status: "none", url: null };

function formatDate(value?: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

function formatDateTime(value?: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

export function SavedReceiptPage() {
  const { t, language } = useFactoryTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const receiptId = searchParams.get("id");
  const { receipt, error, voidReceipt } = useSavedReceiptDetail(receiptId);
  const [voidOpen, setVoidOpen] = React.useState(false);
  const [attachmentPreview, setAttachmentPreview] = React.useState<AttachmentPreview>(EMPTY_PREVIEW);

  React.useEffect(() => {
    const attachmentId = receipt?.attachmentId;
    if (!attachmentId) {
      setAttachmentPreview(EMPTY_PREVIEW);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;
    setAttachmentPreview({ status: "loading", url: null });

    attachmentsApi
      .downloadWithName(attachmentId)
      .then(({ blob }) => {
        objectUrl = URL.createObjectURL(blob);
        if (!active) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setAttachmentPreview({
          status: "ready",
          url: objectUrl,
        });
      })
      .catch(() => {
        if (active) setAttachmentPreview({ status: "error", url: null });
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [receipt?.attachmentId]);

  const normalizedReceiptStatus = receipt?.receiptStatus.toLowerCase() ?? "";
  const isVoided = normalizedReceiptStatus === "voided" || normalizedReceiptStatus === "cancelled" || normalizedReceiptStatus === "canceled";
  const canVoid = Boolean(receiptId) && !isVoided;
  const hasWacSpike = receipt?.lines.some((line) => line.wacPriceSpike) ?? false;
  const subtotal = receipt?.lines.reduce((sum, line) => sum + line.lineSubtotal, 0) ?? 0;
  const taxTotal = receipt?.lines.reduce((sum, line) => sum + line.taxAmount, 0) ?? 0;

  function handlePrintSupplierReceipt() {
    if (!attachmentPreview.url) return;
    const printWindow = window.open("", "_blank");
    printWindow?.addEventListener("load", () => printWindow.print(), { once: true });
    if (printWindow) printWindow.location.href = attachmentPreview.url;
  }

  if (!receipt) {
    return (
      <PageContainer>
        <StatusBanner
          tone={error ? "danger" : "info"}
          title={error ? t("goodsReceipts.receiptLoadFailed") : t("No receipt selected", "لم يتم اختيار إيصال")}
          description={
            error ??
            t(
              "Open a saved goods receipt from the list, or record a new one.",
              "افتح إيصال استلام محفوظاً من القائمة، أو سجّل إيصالاً جديداً.",
            )
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        icon={isVoided ? Trash2 : CheckCircle2}
        iconTone={isVoided ? "danger" : "success"}
        title={t("goodsReceipts.goodsReceiptResult")}
        description={t("A clear summary of the receipt, stock and invoice.", "ملخص واضح للاستلام والمخزون والفاتورة.")}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={attachmentPreview.status !== "ready"}
              onClick={handlePrintSupplierReceipt}
            >
              {attachmentPreview.status === "loading" ? <Spinner className="size-3.5" /> : <Printer className="size-3.5" />}
              {t("Print supplier receipt", "طباعة وصل المورد")}
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/inventory/goods-receipts">
                <ArrowLeft className="size-3.5" />
                {t("goodsReceipts.savedReceipts")}
              </Link>
            </Button>
            <Button size="sm" onClick={() => router.push("/dashboard/inventory/new-goods-receipt")}>
              <Plus className="size-3.5" />
              {t("goodsReceipts.recordAnotherReceipt")}
            </Button>
            {canVoid ? (
              <Button variant="destructive" size="sm" onClick={() => setVoidOpen(true)}>
                <Trash2 className="size-3.5" />
                {t("goodsReceipts.voidReceipt")}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="receipt-print-root space-y-5">
        <header className="receipt-print-only hidden border-b-2 border-foreground pb-4">
          <div className="flex items-start justify-between gap-6">
            <div>
              <p className="text-xl font-bold">{t("Goods receipt", "استلام بضاعة")}</p>
              <p className="mt-1 text-sm text-muted-foreground">Maharaja Factory OS</p>
            </div>
            <div className="text-end">
              <p className="font-mono text-base font-bold" dir="ltr">{receipt.invoiceNumber}</p>
              <p className="mt-1 text-xs">{formatDateTime(receipt.receivedDate)}</p>
            </div>
          </div>
        </header>

        {error ? <StatusBanner tone="danger" title={t("goodsReceipts.receiptLoadFailed")} description={error} /> : null}

        {isVoided ? (
          <StatusBanner
            tone="danger"
            icon={Trash2}
            title={t("goodsReceipts.receiptVoided")}
            description={t("goodsReceipts.receiptVoidedDescription")}
          />
        ) : null}

        {hasWacSpike ? (
          <StatusBanner
            tone="warning"
            icon={TrendingUp}
            title={t("goodsReceipts.wacPriceSpikeAlert")}
            description={t("goodsReceipts.oneOrMoreLinesMovedWac")}
          />
        ) : null}

        <SectionCard
          className="receipt-print-section"
          icon={PackageCheck}
          title={t("Receipt summary", "ملخص الاستلام")}
          description={t("The essential invoice and receiving information.", "أهم بيانات الفاتورة والاستلام.")}
        >
          <MetricGrid columns={4}>
            <Metric icon={CheckCircle2} label={t("goodsReceipts.receiptStatus")} value={t(receipt.receiptStatus, "محفوظ")} tone={isVoided ? "danger" : "success"} />
            <Metric icon={ReceiptText} label={t("goodsReceipts.invoiceNumber")} value={<bdi>{receipt.invoiceNumber}</bdi>} />
            <Metric icon={Boxes} label={t("goodsReceipts.supplier")} value={receipt.supplier} />
            <Metric icon={CircleDollarSign} label={t("goodsReceipts.totalReceiptValue")} value={formatMoney(receipt.totalValue)} tone="info" />
            <Metric icon={CalendarDays} label={t("goodsReceipts.invoiceDate")} value={formatDate(receipt.invoiceDate)} />
            <Metric icon={History} label={t("goodsReceipts.recordedAt")} value={formatDateTime(receipt.receivedDate)} />
            <Metric icon={Hash} label={t("goodsReceipts.receiptLines")} value={receipt.lines.length} />
            <Metric icon={History} label={t("goodsReceipts.purchaseinvoiceId")} value={shortId(receipt.purchaseInvoiceId, "GR")} />
          </MetricGrid>
        </SectionCard>

        <SectionCard
          className="gap-2 py-3 sm:gap-2 sm:py-3 lg:gap-2 lg:py-3"
          icon={Boxes}
          title={t("Receipt details", "تفاصيل الاستلام")}
          description={t(
            "Received items and financial totals in one place.",
            "الأصناف المستلمة والإجماليات المالية في مكان واحد.",
          )}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table layout="content" className="text-xs [&_td]:!px-2 [&_td]:!py-2 [&_td]:text-center [&_th]:!h-9 [&_th]:!px-2 [&_th]:text-center">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-48 ps-4">{t("goodsReceipts.sku")}</TableHead>
                  <TableHead className="min-w-28">{t("goodsReceipts.quantity")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.unitPrice")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.lineSubtotal")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.taxAmount")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.lineTotal")}</TableHead>
                  <TableHead className="min-w-40">{t("goodsReceipts.paymentType")}</TableHead>
                  <TableHead className="min-w-40 pe-4">{t("goodsReceipts.generatedBatchId")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receipt.lines.map((line) => (
                  <TableRow key={line.generatedBatchId} className="receipt-print-row">
                    <TableCell className="ps-4">
                      <p className="font-medium text-foreground">{line.skuName}</p>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">{line.skuCode}</p>
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      {formatQuantity(line.quantityGrams, line.unitOfMeasure, language === "ar" ? "ar" : "en")}
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.unitPricePerGram, 4)}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.lineSubtotal)}</TableCell>
                    <TableCell className="text-xs">
                      <p className="font-mono tabular-nums">{formatMoney(line.taxAmount)}</p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        {line.taxTreatment === "taxable"
                          ? `${t("goodsReceipts.taxable")} ${line.taxRate}%`
                          : line.taxTreatment
                            ? t(`goodsReceipts.${line.taxTreatment === "exempt" ? "exempt" : "zeroRated"}`)
                            : "—"}
                      </p>
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(line.lineTotal)}</TableCell>
                    <TableCell className="text-xs">
                      <p>{line.paymentType ? t(`goodsReceipts.${line.paymentType}`) : "—"}</p>
                      {line.paymentType === "credit" ? <p className="mt-0.5 text-[10px] text-muted-foreground">{line.dueDate ?? "—"}</p> : null}
                    </TableCell>
                    <TableCell className="pe-4 text-xs">
                      <p className="font-mono tabular-nums">{shortId(line.generatedBatchId, "BAT")}</p>
                      {line.expiryDate ? (
                        <p className="mt-0.5 text-[10px] text-muted-foreground">{t("goodsReceipts.expiryDate")}: {line.expiryDate}</p>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>

          <div className="border-t bg-muted/10">
            <section className="receipt-print-section max-w-2xl p-4 sm:p-5" aria-labelledby="receipt-financial-summary">
              <div className="mb-4 flex items-center gap-2">
                <CircleDollarSign className="size-4 text-muted-foreground" aria-hidden="true" />
                <div>
                  <h3 id="receipt-financial-summary" className="font-heading text-sm font-semibold">
                    {t("Financial summary", "الملخص المالي")}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("Totals calculated from all received items.", "إجماليات كل الأصناف المستلمة.")}
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4 border-b pb-3 text-sm">
                  <span className="text-muted-foreground">{t("goodsReceipts.subtotal")}</span>
                  <strong className="font-mono tabular-nums">{formatMoney(subtotal)}</strong>
                </div>
                <div className="flex items-center justify-between gap-4 border-b pb-3 text-sm">
                  <span className="text-muted-foreground">{t("goodsReceipts.taxAmount")}</span>
                  <strong className="font-mono tabular-nums">{formatMoney(taxTotal)}</strong>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-lg bg-primary/10 p-3">
                  <span className="font-semibold">{t("goodsReceipts.totalReceiptValue")}</span>
                  <strong className="font-mono text-lg tabular-nums text-primary">{formatMoney(receipt.totalValue)}</strong>
                </div>
              </div>
            </section>
          </div>
        </SectionCard>

        <footer className="receipt-print-only hidden border-t pt-3 text-xs text-muted-foreground">
          <div className="flex items-center justify-between gap-4">
            <span>{t("Printed from Maharaja Factory OS", "طُبع من نظام مصنع مهراجا")}</span>
            <span className="font-mono" dir="ltr">{receipt.invoiceNumber}</span>
          </div>
        </footer>
      </div>

      <ConfirmDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title={t("goodsReceipts.voidReceipt")}
        description={t("goodsReceipts.voidReceiptDescription")}
        confirmLabel={t("goodsReceipts.voidReceipt")}
        cancelLabel={t("goodsReceipts.cancel")}
        variant="destructive"
        onConfirm={voidReceipt}
      />
    </PageContainer>
  );
}
