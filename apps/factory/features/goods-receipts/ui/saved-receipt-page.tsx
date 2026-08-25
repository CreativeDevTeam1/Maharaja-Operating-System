"use client";

import * as React from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Boxes,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Hash,
  History,
  Pencil,
  PackageCheck,
  Printer,
  ReceiptText,
  TrendingUp,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  ButtonGroup,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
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
  contentType: string | null;
};

const EMPTY_PREVIEW: AttachmentPreview = { status: "none", url: null, contentType: null };
const ACTION_BUTTON_CLASS = "hover:shadow-sm";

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

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export function SavedReceiptPage() {
  const { t, language } = useFactoryTranslation();
  const searchParams = useSearchParams();
  const receiptId = searchParams.get("id");
  const { user } = useSession();
  const { receipt, error, voidReceipt, updateReceipt } = useSavedReceiptDetail(receiptId);
  const [voidOpen, setVoidOpen] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [invoiceNumber, setInvoiceNumber] = React.useState("");
  const [invoiceDate, setInvoiceDate] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [editReason, setEditReason] = React.useState("");
  const [editLines, setEditLines] = React.useState<Record<string, { quantity: string; unitCost: string }>>({});
  const [editNotice, setEditNotice] = React.useState<string | null>(null);
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [editError, setEditError] = React.useState<string | null>(null);
  const [attachmentPreview, setAttachmentPreview] = React.useState<AttachmentPreview>(EMPTY_PREVIEW);

  React.useEffect(() => {
    const attachmentId = receipt?.attachmentId;
    if (!attachmentId) {
      setAttachmentPreview(EMPTY_PREVIEW);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;
    setAttachmentPreview({ status: "loading", url: null, contentType: null });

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
          contentType: blob.type,
        });
      })
      .catch(() => {
        if (active) setAttachmentPreview({ status: "error", url: null, contentType: null });
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [receipt?.attachmentId]);

  const normalizedReceiptStatus = receipt?.receiptStatus.toLowerCase() ?? "";
  const isVoided = normalizedReceiptStatus === "voided" || normalizedReceiptStatus === "cancelled" || normalizedReceiptStatus === "canceled";
  const canVoid = Boolean(receiptId) && !isVoided && Boolean(user?.permissions.includes("goods_receipts.record"));
  const withinEditWindow = receipt ? Date.now() < new Date(receipt.receivedDate).getTime() + 24 * 60 * 60 * 1000 : false;
  const canEdit = !isVoided && (user?.role === "general_manager" || user?.role === "inventory_manager");
  const requiresOwnerApproval = !withinEditWindow;
  const hasWacSpike = receipt?.lines.some((line) => line.wacPriceSpike) ?? false;
  const subtotal = receipt?.lines.reduce((sum, line) => sum + line.lineSubtotal, 0) ?? 0;
  const taxTotal = receipt?.lines.reduce((sum, line) => sum + line.taxAmount, 0) ?? 0;

  function openEdit() {
    if (!receipt) return;
    setInvoiceNumber(receipt.invoiceNumber);
    setInvoiceDate(receipt.invoiceDate.slice(0, 10));
    setNotes(receipt.notes ?? "");
    setEditReason("");
    setEditLines(Object.fromEntries(receipt.lines.map((line) => [line.generatedBatchId, {
      quantity: String(line.quantityGrams),
      unitCost: String(line.unitPricePerGram),
    }])));
    setEditError(null);
    setEditOpen(true);
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!receipt) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const lines = receipt.lines.map((line) => ({
        inventoryBatchId: line.generatedBatchId,
        quantityReceived: Number(editLines[line.generatedBatchId]?.quantity),
        unitCost: Number(editLines[line.generatedBatchId]?.unitCost),
      }));
      if (lines.some((line) => !Number.isFinite(line.quantityReceived) || line.quantityReceived <= 0 || !Number.isFinite(line.unitCost) || line.unitCost < 0))
        throw new Error(t("Quantity must be positive and unit cost cannot be negative.", "يجب أن تكون الكمية أكبر من صفر ولا يجوز أن يكون السعر سالبًا."));
      if (requiresOwnerApproval && !editReason.trim())
        throw new Error(t("A reason is required for a late edit request.", "سبب طلب التعديل المتأخر مطلوب."));
      await updateReceipt({
        invoiceNumber,
        invoiceDate,
        notes: notes.trim() || null,
        reason: requiresOwnerApproval ? editReason.trim() : null,
        lines,
      }, requiresOwnerApproval);
      setEditOpen(false);
      setEditNotice(requiresOwnerApproval
        ? t("Late edit request sent to the Super Admin.", "تم إرسال طلب التعديل المتأخر إلى المالك.")
        : t("Invoice updated successfully.", "تم تعديل الفاتورة بنجاح."));
    } catch (cause) {
      setEditError(cause instanceof Error ? cause.message : t("Unable to update invoice", "تعذر تعديل الفاتورة"));
    } finally {
      setSavingEdit(false);
    }
  }

  function handlePrintSupplierReceipt() {
    if (!attachmentPreview.url || !receipt) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const attachment = attachmentPreview.contentType?.startsWith("image/")
      ? `<img class="receipt" src="${attachmentPreview.url}" alt="" />`
      : `<embed class="receipt" src="${attachmentPreview.url}" type="application/pdf" />`;

    printWindow.document.write(`<!doctype html>
      <html><head><title>${t("Supplier receipt", "وصل المورد")}</title><style>
        @page { size: A4; margin: 12mm; }
        * { box-sizing: border-box; }
        body { margin: 0; color: #231f20; font-family: Arial, sans-serif; }
        header { display: flex; align-items: center; justify-content: space-between; gap: 24px; border-bottom: 2px solid #f15b2a; padding-bottom: 10px; margin-bottom: 12px; }
        .logo { width: 64px; height: 64px; object-fit: contain; }
        .meta { text-align: end; }
        .meta strong { display: block; font-size: 18px; }
        .meta span { display: block; margin-top: 4px; font-size: 12px; color: #666; }
        .receipt { display: block; width: 100%; height: calc(100vh - 110px); object-fit: contain; border: 0; }
      </style></head><body>
        <header>
          <img class="logo" src="${window.location.origin}/Responsive-logo-light-mode.svg" alt="Maharaja" />
          <div class="meta"><strong>${t("Supplier receipt", "وصل المورد")}</strong><span>${escapeHtml(receipt.invoiceNumber)}</span></div>
        </header>
        ${attachment}
        <script>window.addEventListener("load",function(){setTimeout(function(){window.print()},750)})</script>
      </body></html>`);
    printWindow.document.close();
  }

  function handlePrintReceiptResult() {
    if (!receipt) return;
    const previousTitle = document.title;
    const invoiceReference = receipt.invoiceNumber.trim().replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "-");
    const internalReference = shortId(receipt.purchaseInvoiceId, "GR");
    document.title = `استلام-${invoiceReference ? `${invoiceReference}-` : ""}${internalReference}`;
    try {
      window.print();
    } finally {
      document.title = previousTitle;
    }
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
            <ButtonGroup aria-label={t("Print actions", "إجراءات الطباعة")}>
              <Button variant="outline" size="sm" className={ACTION_BUTTON_CLASS} onClick={handlePrintReceiptResult}>
                <Printer data-icon="inline-start" />
                {t("Print result", "طباعة النتيجة")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className={ACTION_BUTTON_CLASS}
                loading={attachmentPreview.status === "loading"}
                loadingText={t("Loading", "تحميل")}
                disabled={attachmentPreview.status !== "ready"}
                onClick={handlePrintSupplierReceipt}
              >
                <ReceiptText data-icon="inline-start" />
                {t("Supplier receipt", "وصل المورد")}
              </Button>
            </ButtonGroup>
            {canEdit ? (
              <Button variant="outline" size="sm" className={ACTION_BUTTON_CLASS} onClick={openEdit}>
                <Pencil data-icon="inline-start" />
                {requiresOwnerApproval ? t("Request invoice edit", "طلب تعديل الفاتورة") : t("Edit invoice", "تعديل الفاتورة")}
              </Button>
            ) : null}
            {canVoid ? (
              <Button variant="destructive" size="sm" className={ACTION_BUTTON_CLASS} onClick={() => setVoidOpen(true)}>
                <Trash2 data-icon="inline-start" />
                {t("goodsReceipts.voidReceipt")}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="receipt-print-root space-y-5">
        <header className="receipt-print-header receipt-print-only hidden border-b-2 border-foreground pb-4">
          <div className="flex items-start justify-between gap-6">
            <div className="flex items-center gap-3">
              <Image src="/Responsive-logo-light-mode.svg" alt="Maharaja" width={64} height={64} priority className="size-16 object-contain" />
              <div>
                <p className="text-xl font-bold">{t("Goods receipt", "استلام بضاعة")}</p>
              </div>
            </div>
            <div className="text-end">
              <p className="font-mono text-base font-bold" dir="ltr">{receipt.invoiceNumber}</p>
              <p className="mt-1 text-xs">{formatDateTime(receipt.receivedDate)}</p>
            </div>
          </div>
        </header>

        {error ? <StatusBanner tone="danger" title={t("goodsReceipts.receiptLoadFailed")} description={error} /> : null}
        {editNotice ? <StatusBanner tone="success" title={t("Invoice edit", "تعديل الفاتورة")} description={editNotice} /> : null}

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
          className="receipt-print-section receipt-print-summary-card"
          icon={PackageCheck}
          title={t("Receipt summary", "ملخص الاستلام")}
          description={t("The essential invoice and receiving information.", "أهم بيانات الفاتورة والاستلام.")}
        >
          <MetricGrid columns={4} className="receipt-print-metrics">
            <Metric icon={CheckCircle2} label={t("goodsReceipts.receiptStatus")} value={t(receipt.receiptStatus, "محفوظ")} tone={isVoided ? "danger" : "success"} />
            <Metric icon={ReceiptText} label={t("goodsReceipts.invoiceNumber")} value={<bdi>{receipt.invoiceNumber}</bdi>} />
            <Metric icon={Boxes} label={t("goodsReceipts.supplier")} value={receipt.supplier} />
            <Metric icon={CircleDollarSign} label={t("goodsReceipts.totalReceiptValue")} value={formatMoney(receipt.totalValue)} tone="info" />
            <Metric icon={CalendarDays} label={t("goodsReceipts.invoiceDate")} value={formatDate(receipt.invoiceDate)} />
            <Metric icon={History} label={t("goodsReceipts.recordedAt")} value={formatDateTime(receipt.receivedDate)} />
            <Metric icon={Hash} label={t("goodsReceipts.receiptLines")} value={receipt.lines.length} />
            <Metric icon={History} label={t("goodsReceipts.purchaseinvoiceId")} value={shortId(receipt.purchaseInvoiceId, "GR")} />
            <Metric icon={ReceiptText} label={t("Notes", "ملاحظات")} value={receipt.notes || "—"} />
          </MetricGrid>
        </SectionCard>

        <SectionCard
          className="receipt-print-details-card gap-2 py-3 sm:gap-2 sm:py-3 lg:gap-2 lg:py-3"
          icon={Boxes}
          title={t("Receipt details", "تفاصيل الاستلام")}
          description={t(
            "Received items and financial totals in one place.",
            "الأصناف المستلمة والإجماليات المالية في مكان واحد.",
          )}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table layout="content" className="text-xs [&_td]:!px-2 [&_td]:!py-2.5 [&_td]:text-center [&_th]:!h-9 [&_th]:!bg-muted/40 [&_th]:!px-2 [&_th]:font-semibold [&_th]:text-center">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-48">{t("goodsReceipts.sku")}</TableHead>
                  <TableHead className="min-w-28">{t("goodsReceipts.quantity")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.unitPrice")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.lineSubtotal")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.taxAmount")}</TableHead>
                  <TableHead className="min-w-32">{t("goodsReceipts.lineTotal")}</TableHead>
                  <TableHead className="min-w-40">{t("goodsReceipts.paymentType")}</TableHead>
                  <TableHead className="min-w-40">{t("goodsReceipts.generatedBatchId")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receipt.lines.map((line) => (
                  <TableRow key={line.generatedBatchId} className="receipt-print-row hover:bg-primary/[0.03]">
                    <TableCell>
                      <div className="flex flex-col items-center gap-1">
                        <p className="text-sm font-semibold text-foreground">{line.skuName}</p>
                        <Badge variant="outline" className="receipt-data-pill h-5 font-mono text-[10px] text-muted-foreground">
                          {line.skuCode}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <strong className="font-mono text-sm font-semibold tabular-nums">
                        {formatQuantity(line.quantityGrams, line.unitOfMeasure, language === "ar" ? "ar" : "en")}
                      </strong>
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatMoney(line.unitPricePerGram, 4)}</TableCell>
                    <TableCell className="font-mono text-xs font-medium tabular-nums">{formatMoney(line.lineSubtotal)}</TableCell>
                    <TableCell className="text-xs">
                      <div className="flex flex-col items-center gap-1">
                        <strong className="font-mono font-semibold tabular-nums">
                          <bdi dir="ltr">{formatMoney(line.taxAmount)}</bdi>
                        </strong>
                        <Badge variant={line.taxTreatment === "taxable" ? "info" : "outline"} className="receipt-data-pill text-[10px]">
                          {line.taxTreatment === "taxable"
                            ? `${t("goodsReceipts.taxable")} ${line.taxRate}%`
                            : line.taxTreatment
                              ? t(`goodsReceipts.${line.taxTreatment === "exempt" ? "exempt" : "zeroRated"}`)
                              : "—"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <strong className="receipt-screen-accent inline-flex rounded-md bg-primary/10 px-2 py-1 font-mono text-sm font-bold tabular-nums text-primary">
                        <bdi dir="ltr">{formatMoney(line.lineTotal)}</bdi>
                      </strong>
                    </TableCell>
                    <TableCell className="text-xs">
                      <Badge variant={line.paymentType === "cash" ? "success" : line.paymentType === "credit" ? "warning" : "outline"} className="receipt-data-pill">
                        {line.paymentType ? t(`goodsReceipts.${line.paymentType}`) : "—"}
                      </Badge>
                      {line.paymentType === "credit" ? (
                        <p className="mt-1 flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                          <CalendarDays className="receipt-screen-only size-3" aria-hidden="true" />
                          {line.dueDate ?? "—"}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-xs">
                      <Badge variant="outline" className="receipt-data-pill font-mono text-[10px] tabular-nums">
                        {shortId(line.generatedBatchId, "BAT")}
                      </Badge>
                      {line.expiryDate ? (
                        <p className="mt-1 text-[10px] text-muted-foreground">{t("goodsReceipts.expiryDate")}: {line.expiryDate}</p>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>

          <div className="border-t bg-muted/10">
            <section className="receipt-print-financial receipt-print-section max-w-2xl p-4 sm:p-5" aria-labelledby="receipt-financial-summary">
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
                <div className="receipt-print-grand-total flex items-center justify-between gap-4 rounded-lg bg-primary/10 p-3">
                  <span className="font-semibold">{t("goodsReceipts.totalReceiptValue")}</span>
                  <strong className="font-mono text-lg tabular-nums text-primary">{formatMoney(receipt.totalValue)}</strong>
                </div>
              </div>
            </section>
          </div>
        </SectionCard>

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
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg" dir={language === "ar" ? "rtl" : "ltr"}>
          <form onSubmit={saveEdit} className="space-y-4">
            <DialogHeader className="text-start">
              <DialogTitle>{requiresOwnerApproval ? t("Request invoice edit", "طلب تعديل الفاتورة") : t("Edit invoice", "تعديل الفاتورة")}</DialogTitle>
              <DialogDescription>
                {requiresOwnerApproval
                  ? t("The 24-hour window has closed. Changes will be sent to the Super Admin for approval.", "انتهت مهلة 24 ساعة. سيتم إرسال التغييرات إلى المالك للموافقة.")
                  : t("You can correct invoice details, quantities and unit costs during the first 24 hours.", "يمكنك تصحيح بيانات الفاتورة والكميات والأسعار خلال أول 24 ساعة.")}
              </DialogDescription>
            </DialogHeader>
            <label className="grid gap-2 text-sm font-medium">
              {t("goodsReceipts.invoiceNumber")}
              <Input value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} required maxLength={100} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              {t("goodsReceipts.invoiceDate")}
              <Input type="date" value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} required max={new Date().toISOString().slice(0, 10)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              {t("Notes", "ملاحظات")}
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} rows={4} />
            </label>
            <div className="space-y-3 border-t pt-4">
              {receipt.lines.map((line) => (
                <div key={line.generatedBatchId} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
                  <p className="sm:col-span-2 text-sm font-semibold">{line.skuCode} · {line.skuName}</p>
                  <label className="grid gap-2 text-sm font-medium">
                    {t("goodsReceipts.quantity")}
                    <Input type="number" min="0.0001" step="0.0001" value={editLines[line.generatedBatchId]?.quantity ?? ""} onChange={(event) => setEditLines((current) => ({ ...current, [line.generatedBatchId]: { quantity: event.target.value, unitCost: current[line.generatedBatchId]?.unitCost ?? "" } }))} required />
                  </label>
                  <label className="grid gap-2 text-sm font-medium">
                    {t("goodsReceipts.unitPrice")}
                    <Input type="number" min="0" step="0.0001" value={editLines[line.generatedBatchId]?.unitCost ?? ""} onChange={(event) => setEditLines((current) => ({ ...current, [line.generatedBatchId]: { quantity: current[line.generatedBatchId]?.quantity ?? "", unitCost: event.target.value } }))} required />
                  </label>
                </div>
              ))}
            </div>
            {requiresOwnerApproval ? (
              <label className="grid gap-2 text-sm font-medium">
                {t("Reason for late edit", "سبب التعديل المتأخر")}
                <Textarea value={editReason} onChange={(event) => setEditReason(event.target.value)} maxLength={1000} rows={3} required />
              </label>
            ) : null}
            {editError ? <p role="alert" className="text-sm text-destructive">{editError}</p> : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)} disabled={savingEdit}>{t("Cancel", "إلغاء")}</Button>
              <Button type="submit" loading={savingEdit} loadingText={t("Saving", "جارٍ الحفظ")}>{requiresOwnerApproval ? t("Send for approval", "إرسال للموافقة") : t("Save changes", "حفظ التعديلات")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
