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
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useLanguagePreference,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useSavedReceipt } from "../application/use-saved-receipt";
import { formatMoney, formatNumber } from "../domain/formatting";
import { DetailMetric } from "./shared/detail-metric";

export function SavedReceiptPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = (en: string, ar: string) => (isRtl ? ar : en);

  const receipt = useSavedReceipt();
  const hasWacSpike = receipt.lines.some((line) => line.wacPriceSpike);

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-green-500/10 ring-1 ring-green-500/20">
            <CheckCircle2 className="size-5 text-green-700 dark:text-green-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Goods Receipt Result", "نتيجة استلام البضاعة")}</h1>
              <Badge variant="outline" className="border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400">
                {t("Receipt status: Saved", "حالة الاستلام: محفوظ")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Created inventory batches, updated stock, WAC, invoice, and finance push result.",
                "الدفعات التي تم إنشاؤها، المخزون المحدث، متوسط التكلفة، الفاتورة، ونتيجة الإرسال المالي.",
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
        </div>
      </div>

      {hasWacSpike ? (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <TrendingUp className="size-4" />
          <AlertTitle>{t("WAC price-spike alert", "تنبيه ارتفاع متوسط التكلفة")}</AlertTitle>
          <AlertDescription>
            {t("One or more lines moved WAC above the configured threshold.", "سطر واحد أو أكثر رفع متوسط التكلفة فوق الحد المحدد.")}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageCheck className="size-4 text-muted-foreground" />
                {t("Receipt Detail", "تفاصيل الاستلام")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Supplier invoice and payment metadata returned after save.", "بيانات المورد والفاتورة والدفع بعد الحفظ.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DetailMetric icon={CheckCircle2} label={t("Receipt status", "حالة الاستلام")} value={t(receipt.receiptStatus, "محفوظ")} tone="success" />
                <DetailMetric icon={Boxes} label={t("Supplier", "المورد")} value={receipt.supplier} />
                <DetailMetric icon={ReceiptText} label={t("Invoice number", "رقم الفاتورة")} value={receipt.invoiceNumber} />
                <DetailMetric icon={FileText} label={t("Invoice type", "نوع الفاتورة")} value={receipt.invoiceType} />
                <DetailMetric
                  icon={Gauge}
                  label={t("Payment terms / due date", "شروط الدفع / تاريخ الاستحقاق")}
                  value={receipt.dueDate ? `${receipt.paymentTerms} / ${receipt.dueDate}` : receipt.paymentTerms}
                />
                <DetailMetric
                  icon={Download}
                  label={t("Uploaded invoice attachment", "مرفق الفاتورة المرفوع")}
                  value={receipt.uploadedInvoiceAttachment}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Boxes className="size-4 text-muted-foreground" />
                {t("Received SKU Lines", "أسطر الأصناف المستلمة")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Per-line quantity, price, batch, stock, and WAC calculations.", "الكمية والسعر والدفعة والمخزون ومتوسط التكلفة لكل سطر.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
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
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="xl:sticky xl:top-20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ReceiptText className="size-4 text-muted-foreground" />
                {t("Invoice & Audit", "الفاتورة والتدقيق")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Purchase invoice, finance status, and idempotency reference.", "فاتورة الشراء وحالة المالية ومرجع منع التكرار.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <DetailMetric icon={ReceiptText} label={t("PurchaseInvoice ID", "رقم فاتورة الشراء")} value={receipt.purchaseInvoiceId} />
              <DetailMetric
                icon={FileText}
                label={t("Financial push status", "حالة الإرسال المالي")}
                value={receipt.financialPushStatus === "Pushed" ? t("Pushed", "تم الإرسال") : t("Queued retry", "في قائمة إعادة المحاولة")}
                tone={receipt.financialPushStatus === "Pushed" ? "success" : "warning"}
              />
              <DetailMetric icon={History} label={t("Audit/idempotency reference", "مرجع التدقيق ومنع التكرار")} value={receipt.auditReference} />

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
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
