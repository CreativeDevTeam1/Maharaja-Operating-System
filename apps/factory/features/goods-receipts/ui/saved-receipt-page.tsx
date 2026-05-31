"use client";

import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Download,
  FileText,
  Gauge,
  History,
  LayoutDashboard,
  PackageCheck,
  Plus,
  ReceiptText,
  TrendingUp,
} from "lucide-react";
import {
  Badge,
  Button,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  Metric,
  MetricGrid,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useSavedReceipt } from "../application/use-saved-receipt";
import { formatMoney, formatNumber } from "../domain/formatting";

export function SavedReceiptPage() {
  const { t } = useFactoryTranslation();
  const receipt = useSavedReceipt();
  const hasWacSpike = receipt.lines.some((line) => line.wacPriceSpike);

  return (
    <PageContainer>
      <PageHeader
        icon={CheckCircle2}
        iconTone="success"
        title={t("Goods Receipt Result", "نتيجة استلام البضاعة")}
        description={t(
          "Created inventory batches, updated stock, WAC, invoice, and finance export result.",
          "الدفعات التي تم إنشاؤها، المخزون المحدث، متوسط التكلفة، الفاتورة، ونتيجة الإرسال المالي.",
        )}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("Back to Goods Receiving", "العودة إلى استلام البضاعة")}
              </a>
            </Button>
            <Button size="sm" asChild>
              <a href="/dashboard/inventory/new-goods-receipt">
                <Plus className="size-3.5" />
                {t("Record Another Receipt", "تسجيل استلام آخر")}
              </a>
            </Button>
          </>
        }
      />

      {hasWacSpike ? (
        <StatusBanner
          tone="warning"
          icon={TrendingUp}
          title={t("WAC price-spike alert", "تنبيه ارتفاع متوسط التكلفة")}
          description={t("One or more lines moved WAC above the configured threshold.", "سطر واحد أو أكثر رفع متوسط التكلفة فوق الحد المحدد.")}
        />
      ) : null}

      <SectionCard
        icon={PackageCheck}
        title={t("Receipt Detail", "تفاصيل الاستلام")}
        description={t("Supplier invoice and payment metadata returned after save.", "بيانات المورد والفاتورة والدفع بعد الحفظ.")}
      >
        <MetricGrid columns={3}>
          <Metric icon={CheckCircle2} label={t("Receipt status", "حالة الاستلام")} value={t(receipt.receiptStatus, "محفوظ")} tone="success" />
          <Metric icon={Boxes} label={t("Supplier", "المورد")} value={receipt.supplier} />
          <Metric icon={ReceiptText} label={t("Invoice number", "رقم الفاتورة")} value={receipt.invoiceNumber} />
          <Metric icon={FileText} label={t("Invoice type", "نوع الفاتورة")} value={receipt.invoiceType} />
          <Metric
            icon={Gauge}
            label={t("Payment terms / due date", "شروط الدفع / تاريخ الاستحقاق")}
            value={receipt.dueDate ? `${receipt.paymentTerms} / ${receipt.dueDate}` : receipt.paymentTerms}
          />
          <Metric icon={Download} label={t("Uploaded invoice attachment", "مرفق الفاتورة المرفوع")} value={receipt.uploadedInvoiceAttachment} />
        </MetricGrid>
      </SectionCard>

      <SectionCard
        icon={Boxes}
        title={t("Received SKU Lines", "أسطر الأصناف المستلمة")}
        description={t("Per-line quantity, price, batch, stock, and WAC calculations.", "الكمية والسعر والدفعة والمخزون ومتوسط التكلفة لكل سطر.")}
        contentPadding="bare"
      >
        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-48 ps-4">{t("SKU", "الصنف")}</TableHead>
                <TableHead className="min-w-36">{t("Quantity in grams", "الكمية بالجرام")}</TableHead>
                <TableHead className="min-w-36">{t("Unit price per gram", "سعر الجرام")}</TableHead>
                <TableHead className="min-w-32">{t("Line total", "إجمالي السطر")}</TableHead>
                <TableHead className="min-w-36">{t("Generated batch ID", "رقم الدفعة المنشأة")}</TableHead>
                <TableHead className="min-w-40">{t("Updated stock quantity", "كمية المخزون المحدثة")}</TableHead>
                <TableHead className="min-w-28">{t("Previous WAC", "متوسط التكلفة السابق")}</TableHead>
                <TableHead className="min-w-28">{t("New WAC", "متوسط التكلفة الجديد")}</TableHead>
                <TableHead className="min-w-36 pe-4">{t("WAC alert", "تنبيه التكلفة")}</TableHead>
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
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.unitPricePerGram, 3)}</TableCell>
                  <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(line.lineTotal)}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{line.generatedBatchId}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatNumber(line.updatedStockQuantity)} g</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.previousWac, 3)}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.newWac, 3)}</TableCell>
                  <TableCell className="pe-4">
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px]",
                        line.wacPriceSpike
                          ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
                          : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                      )}
                    >
                      {line.wacPriceSpike ? t("Triggered", "تم التفعيل") : t("Clear", "سليم")}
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
        title={t("Invoice & Audit", "الفاتورة والتدقيق")}
        description={t("Purchase invoice, finance status, and idempotency reference.", "فاتورة الشراء وحالة المالية ومرجع منع التكرار.")}
        contentClassName="space-y-3"
      >
        <Metric icon={ReceiptText} label={t("PurchaseInvoice ID", "رقم فاتورة الشراء")} value={receipt.purchaseInvoiceId} />
        <Metric
          icon={FileText}
          label={t("Financial push status", "حالة الإرسال المالي")}
          value={receipt.financialPushStatus === "Pushed" ? t("Pushed", "تم الإرسال") : t("Queued retry", "في قائمة إعادة المحاولة")}
          tone={receipt.financialPushStatus === "Pushed" ? "success" : "warning"}
        />
        <Metric icon={History} label={t("Audit/idempotency reference", "مرجع التدقيق ومنع التكرار")} value={receipt.auditReference} />

        <Separator />

        <div className="grid gap-2">
          <Button asChild className="justify-start gap-1.5">
            <a href={`#${receipt.purchaseInvoiceId}`}>
              <ReceiptText className="size-3.5" />
              {t("View PurchaseInvoice", "عرض فاتورة الشراء")}
            </a>
          </Button>
          <Button variant="outline" asChild className="justify-start gap-1.5">
            <a href="#" download>
              <Download className="size-3.5" />
              {t("Download Attachment", "تنزيل المرفق")}
            </a>
          </Button>
          <Button variant="outline" asChild className="justify-start gap-1.5">
            <a href="/dashboard/inventory/new-goods-receipt">
              <Plus className="size-3.5" />
              {t("Record Another Receipt", "تسجيل استلام آخر")}
            </a>
          </Button>
          <Button variant="outline" asChild className="justify-start gap-1.5">
            <a href="/dashboard">
              <LayoutDashboard className="size-3.5" />
              {t("Back to Dashboard", "العودة إلى لوحة التحكم")}
            </a>
          </Button>
          <Button variant="outline" asChild className="justify-start gap-1.5">
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Goods Receiving", "العودة إلى استلام البضاعة")}
            </a>
          </Button>
        </div>
      </SectionCard>
    </PageContainer>
  );
}
