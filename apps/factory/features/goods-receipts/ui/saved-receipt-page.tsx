"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Download,
  FileText,
  Gauge,
  History,
  PackageCheck,
  Plus,
  Printer,
  ReceiptText,
  TrendingUp,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Badge,
  Button,
  DetailsDialogGrid,
  DetailsDialogItem,
  Input,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ViewDetailsDialog,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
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
import { formatMoney, formatNumber } from "../domain/formatting";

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
  const { t, dir } = useFactoryTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const receiptId = searchParams.get("id");
  const { receipt, error, voidReceipt, attachSignedReceipt } = useSavedReceiptDetail(receiptId);
  const [voidOpen, setVoidOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [signedReceiptFile, setSignedReceiptFile] = useState<File | null>(null);
  const [signedReceiptBusy, setSignedReceiptBusy] = useState(false);
  const [signedReceiptError, setSignedReceiptError] = useState<string | null>(null);
  const hasWacSpike = receipt?.lines.some((line) => line.wacPriceSpike) ?? false;

  async function handleDownload(attachmentId: string, fallbackName: string) {
    setDownloading(true);
    try {
      const { blob, fileName } = await attachmentsApi.downloadWithName(attachmentId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName ?? fallbackName;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  async function handleSignedReceiptUpload() {
    if (!signedReceiptFile) return;
    setSignedReceiptBusy(true);
    setSignedReceiptError(null);
    try {
      await attachSignedReceipt(signedReceiptFile);
      setSignedReceiptFile(null);
    } catch (cause) {
      setSignedReceiptError(cause instanceof Error ? cause.message : t("Upload failed", "فشل رفع المستند"));
    } finally {
      setSignedReceiptBusy(false);
    }
  }
  const normalizedReceiptStatus = receipt?.receiptStatus.toLowerCase() ?? "";
  const isVoided = normalizedReceiptStatus === "voided" || normalizedReceiptStatus === "cancelled" || normalizedReceiptStatus === "canceled";
  const canVoid = Boolean(receiptId) && !isVoided;

  async function handleVoidReceipt() {
    await voidReceipt();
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
    <>
      <div className="print:hidden">
        <PageContainer>
      <PageHeader
        icon={isVoided ? Trash2 : CheckCircle2}
        iconTone={isVoided ? "danger" : "success"}
        title={t("goodsReceipts.goodsReceiptResult")}
        description={t("goodsReceipts.createdInventoryBatchesUpdatedStockWac")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/inventory">
                <ArrowLeft className="size-3.5" />
                {t("goodsReceipts.backToGoodsReceiving")}
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="size-3.5" />
              {t("Print supplier receipt", "طباعة إيصال المورد")}
            </Button>
            <Button size="sm" onClick={() => router.push("/dashboard/inventory/new-goods-receipt")}>
              <Plus className="size-3.5" />
              {t("goodsReceipts.recordAnotherReceipt")}
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/inventory/goods-receipts">
                <ReceiptText className="size-3.5" />
                {t("goodsReceipts.savedReceipts")}
              </Link>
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

      {error ? (
        <StatusBanner tone="danger" title={t("goodsReceipts.receiptLoadFailed")} description={error} />
      ) : null}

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
        icon={PackageCheck}
        title={t("goodsReceipts.receiptDetail")}
        description={t("goodsReceipts.supplierInvoiceAndPaymentMetadataReturned")}
      >
        <MetricGrid columns={3}>
          <Metric
            icon={CheckCircle2}
            label={t("goodsReceipts.receiptStatus")}
            value={t(receipt.receiptStatus, "محفوظ")}
            tone={isVoided ? "danger" : "success"}
          />
          <Metric icon={Boxes} label={t("goodsReceipts.supplier")} value={receipt.supplier} />
          <Metric icon={ReceiptText} label={t("goodsReceipts.invoiceNumber")} value={receipt.invoiceNumber} />
          <Metric icon={FileText} label={t("goodsReceipts.invoiceType")} value={receipt.invoiceType} />
          <Metric
            icon={Gauge}
            label={t("goodsReceipts.paymentTermsDueDate")}
            value={receipt.dueDate ? `${receipt.paymentTerms} / ${receipt.dueDate}` : receipt.paymentTerms}
          />
        </MetricGrid>
      </SectionCard>

      <SectionCard
        icon={Boxes}
        title={t("goodsReceipts.receivedSkuLines")}
        description={t("goodsReceipts.perLineQuantityPriceBatchStock")}
        contentPadding="bare"
      >
        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-48 ps-4">{t("goodsReceipts.sku")}</TableHead>
                <TableHead className="min-w-36">{t("goodsReceipts.quantityInGrams")}</TableHead>
                <TableHead className="min-w-36">{t("goodsReceipts.unitPricePerGram")}</TableHead>
                <TableHead className="min-w-32">{t("goodsReceipts.lineTotal")}</TableHead>
                <TableHead className="min-w-36">{t("goodsReceipts.generatedBatchId")}</TableHead>
                <TableHead className="min-w-32">{t("goodsReceipts.expiryDate")}</TableHead>
                <TableHead className="min-w-40">{t("goodsReceipts.updatedStockQuantity")}</TableHead>
                <TableHead className="min-w-28">{t("goodsReceipts.previousWac")}</TableHead>
                <TableHead className="min-w-28">{t("goodsReceipts.newWac")}</TableHead>
                <TableHead className="min-w-36 pe-4">{t("goodsReceipts.wacAlert")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receipt.lines.map((line) => (
                <TableRow key={line.generatedBatchId}>
                  <TableCell className="ps-4">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{line.skuName}</p>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">{line.skuCode}</p>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatNumber(line.quantityGrams)} g</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.unitPricePerGram, 4)}</TableCell>
                  <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(line.lineTotal)}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{shortId(line.generatedBatchId, "BAT")}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{line.expiryDate ?? "—"}</TableCell>
                  {/* An em dash where the API cannot report the value — better than a
                      confident zero on a WAC column. */}
                  <TableCell className="font-mono text-xs tabular-nums">
                    {line.updatedStockQuantity == null ? "—" : `${formatNumber(line.updatedStockQuantity)} g`}
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {line.previousWac == null ? "—" : formatMoney(line.previousWac, 4)}
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {line.newWac == null ? "—" : formatMoney(line.newWac, 4)}
                  </TableCell>
                  <TableCell className="pe-4">
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px]",
                        line.wacPriceSpike
                          ? "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground"
                          : "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground",
                      )}
                    >
                      {line.wacPriceSpike ? t("goodsReceipts.triggered") : t("goodsReceipts.clear")}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTableScroll>
      </SectionCard>

      <SectionCard
        icon={ReceiptText}
        title={t("goodsReceipts.invoiceAudit")}
        description={t("goodsReceipts.purchaseInvoiceFinanceStatusAndIdempotency")}
        contentClassName="space-y-3"
      >
        <Metric icon={ReceiptText} label={t("goodsReceipts.purchaseinvoiceId")} value={shortId(receipt.purchaseInvoiceId, "GR")} />
        <Metric icon={FileText} label={t("goodsReceipts.invoiceDate")} value={formatDate(receipt.invoiceDate)} />
        <Metric icon={History} label={t("goodsReceipts.recordedAt")} value={formatDateTime(receipt.receivedDate)} />
        <Metric
          icon={History}
          label={t("goodsReceipts.dateDifference")}
          value={receipt.backdatedDays > 0
            ? t("goodsReceipts.backdatedByDays", { count: receipt.backdatedDays })
            : t("goodsReceipts.recordedSameDay")}
          tone={receipt.backdatedDays > 0 ? "warning" : "success"}
        />
        <Metric
          icon={FileText}
          label={t("goodsReceipts.financialPushStatus_2")}
          value={
            receipt.financialPushStatus === "Pushed"
              ? t("goodsReceipts.pushed")
              : receipt.financialPushStatus === "Queued"
                ? t("goodsReceipts.queuedForFinance")
                : t("goodsReceipts.queuedRetry")
          }
          tone={receipt.financialPushStatus === "Pushed" ? "success" : "warning"}
        />
        <Metric icon={History} label={t("goodsReceipts.auditIdempotencyReference")} value={receipt.auditReference} />

        <Separator />

        <div className="grid gap-2">
          <ViewDetailsDialog
            trigger={(
              <Button className="justify-start gap-1.5">
                <FileText className="size-3.5" />
                {t("goodsReceipts.viewPurchaseinvoice")}
              </Button>
            )}
            title={t("goodsReceipts.viewPurchaseinvoice")}
            description={receipt.invoiceNumber}
            closeLabel={t("common.closeDetails", "إغلاق التفاصيل")}
            dir={dir}
            footer={(
              <Button
                className="w-full gap-1.5"
                disabled={!receipt.attachmentId || downloading}
                onClick={() => receipt.attachmentId && void handleDownload(receipt.attachmentId, "supplier-invoice")}
              >
                <Download className="size-3.5" />
                {downloading ? t("goodsReceipts.downloading") : t("Download purchase invoice", "تنزيل فاتورة الشراء")}
              </Button>
            )}
          >
            <DetailsDialogGrid>
              <DetailsDialogItem label={t("goodsReceipts.invoiceNumber")} value={receipt.invoiceNumber} valueClassName="font-mono text-xs" />
              <DetailsDialogItem label={t("goodsReceipts.purchaseinvoiceId")} value={<bdi>{shortId(receipt.purchaseInvoiceId, "GR")}</bdi>} valueClassName="font-mono text-xs" />
              <DetailsDialogItem label={t("goodsReceipts.invoiceDate")} value={formatDate(receipt.invoiceDate)} />
              <DetailsDialogItem label={t("goodsReceipts.recordedAt")} value={formatDateTime(receipt.receivedDate)} />
              <DetailsDialogItem
                label={t("goodsReceipts.dateDifference")}
                value={receipt.backdatedDays > 0
                  ? t("goodsReceipts.backdatedByDays", { count: receipt.backdatedDays })
                  : t("goodsReceipts.recordedSameDay")}
              />
              <DetailsDialogItem wide label={t("goodsReceipts.uploadedInvoiceAttachment")} value={receipt.uploadedInvoiceAttachment || t("Not available", "غير متاح")} />
              <DetailsDialogItem label={t("goodsReceipts.financialPushStatus_2")} value={receipt.financialPushStatus} />
              <DetailsDialogItem label={t("goodsReceipts.auditIdempotencyReference")} value={<bdi>{receipt.auditReference}</bdi>} valueClassName="font-mono text-xs" />
            </DetailsDialogGrid>
          </ViewDetailsDialog>
          <Button
            variant="outline"
            className="justify-start gap-1.5"
            onClick={() => router.push("/dashboard/inventory/new-goods-receipt")}
          >
            <Plus className="size-3.5" />
            {t("goodsReceipts.recordAnotherReceipt")}
          </Button>
          <Button variant="outline" asChild className="justify-start gap-1.5">
            <Link href="/dashboard/inventory">
              <ArrowLeft className="size-3.5" />
              {t("goodsReceipts.backToGoodsReceiving")}
            </Link>
          </Button>
        </div>
      </SectionCard>

      <SectionCard
        icon={Upload}
        title={t("Signed supplier receipt", "إيصال المورد الموقّع")}
        description={t(
          "Print the factory receipt, obtain the supplier's signature, then upload the signed copy here.",
          "اطبع إيصال المصنع واحصل على توقيع المورد، ثم ارفع النسخة الموقعة هنا.",
        )}
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="space-y-1.5">
            <label htmlFor="signed-supplier-receipt" className="text-sm font-medium">
              {t("Signed copy", "النسخة الموقعة")}
            </label>
            <Input
              key={receipt.signedReceiptAttachmentId ?? "unsigned"}
              id="signed-supplier-receipt"
              type="file"
              accept="image/png,image/jpeg,application/pdf"
              onChange={(event) => setSignedReceiptFile(event.target.files?.[0] ?? null)}
            />
          </div>
          <Button
            disabled={!receiptId || !signedReceiptFile || signedReceiptBusy}
            onClick={() => void handleSignedReceiptUpload()}
          >
            <Upload className="size-3.5" />
            {signedReceiptBusy ? t("Uploading…", "جارٍ الرفع…") : t("Upload signed copy", "رفع النسخة الموقعة")}
          </Button>
        </div>
        {signedReceiptError ? <p role="alert" className="text-sm text-destructive">{signedReceiptError}</p> : null}
        {receipt.signedReceiptAttachmentId ? (
          <Button
            variant="outline"
            className="mt-3"
            disabled={downloading}
            onClick={() => void handleDownload(receipt.signedReceiptAttachmentId!, "signed-supplier-receipt")}
          >
            <Download className="size-3.5" />
            {t("Download signed copy", "تنزيل النسخة الموقعة")}
          </Button>
        ) : null}
      </SectionCard>

      <ConfirmDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title={t("goodsReceipts.voidReceipt")}
        description={t("goodsReceipts.voidReceiptDescription")}
        confirmLabel={t("goodsReceipts.voidReceipt")}
        cancelLabel={t("goodsReceipts.cancel")}
        variant="destructive"
        onConfirm={handleVoidReceipt}
      />
        </PageContainer>
      </div>

      <section className="hidden bg-white p-8 text-black print:block" dir={dir}>
        <header className="border-b-2 border-black pb-4 text-center">
          <h1 className="text-2xl font-bold">{t("Maharaja Factory", "مصنع مهراجا")}</h1>
          <p className="mt-1 text-lg font-semibold">{t("Goods receipt acknowledgment", "إقرار استلام بضاعة")}</p>
        </header>

        <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <p><strong>{t("Supplier", "المورد")}:</strong> {receipt.supplier}</p>
          <p><strong>{t("Invoice number", "رقم الفاتورة")}:</strong> <bdi>{receipt.invoiceNumber}</bdi></p>
          <p><strong>{t("Invoice date", "تاريخ الفاتورة")}:</strong> <bdi>{formatDate(receipt.invoiceDate)}</bdi></p>
          <p><strong>{t("Received at", "تاريخ الاستلام")}:</strong> <bdi>{formatDateTime(receipt.receivedDate)}</bdi></p>
          <p><strong>{t("Receipt reference", "مرجع الاستلام")}:</strong> <bdi>{shortId(receipt.purchaseInvoiceId, "GR")}</bdi></p>
          <p><strong>{t("Payment terms", "شروط الدفع")}:</strong> {receipt.paymentTerms}</p>
        </div>

        <table className="mt-6 w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border border-black p-2 text-start">{t("SKU", "الصنف")}</th>
              <th className="border border-black p-2 text-end">{t("Quantity", "الكمية")}</th>
              <th className="border border-black p-2 text-end">{t("Unit price", "سعر الوحدة")}</th>
              <th className="border border-black p-2 text-end">{t("Total", "الإجمالي")}</th>
            </tr>
          </thead>
          <tbody>
            {receipt.lines.map((line) => (
              <tr key={line.generatedBatchId}>
                <td className="border border-black p-2">{line.skuName} · <bdi>{line.skuCode}</bdi></td>
                <td className="border border-black p-2 text-end"><bdi>{formatNumber(line.quantityGrams)} g</bdi></td>
                <td className="border border-black p-2 text-end"><bdi>{formatMoney(line.unitPricePerGram, 4)}</bdi></td>
                <td className="border border-black p-2 text-end"><bdi>{formatMoney(line.lineTotal)}</bdi></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th className="border border-black p-2 text-end" colSpan={3}>{t("Grand total", "الإجمالي الكلي")}</th>
              <th className="border border-black p-2 text-end"><bdi>{formatMoney(receipt.totalValue)}</bdi></th>
            </tr>
          </tfoot>
        </table>

        <p className="mt-6 text-sm leading-7">
          {t(
            "The supplier and factory representative confirm that the goods listed above were delivered and received in the stated quantities.",
            "يقر المورد وممثل المصنع بأن الأصناف الموضحة أعلاه تم تسليمها واستلامها بالكميات المذكورة.",
          )}
        </p>

        <div className="mt-16 grid grid-cols-2 gap-16 text-sm">
          <div className="space-y-8">
            <p className="border-b border-black pb-2">{t("Supplier name", "اسم المورد")}</p>
            <p className="border-b border-black pb-2">{t("Supplier signature", "توقيع المورد")}</p>
            <p className="border-b border-black pb-2">{t("Date", "التاريخ")}</p>
          </div>
          <div className="space-y-8">
            <p className="border-b border-black pb-2">{t("Factory representative", "ممثل المصنع")}</p>
            <p className="border-b border-black pb-2">{t("Signature and stamp", "التوقيع والختم")}</p>
            <p className="border-b border-black pb-2">{t("Date", "التاريخ")}</p>
          </div>
        </div>
      </section>
    </>
  );
}
