"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BadgeAlert,
  BellOff,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Flag,
  Mail,
  MapPin,
  PackageSearch,
  ReceiptText,
  ShieldAlert,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Truck,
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
  useLanguagePreference,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useAlertDetail } from "../application/use-alert-detail";
import { canMarkResolved } from "../domain/resolution";
import {
  categoryIconClass,
  categoryMeta,
  detailCategoryLabel,
  priorityBadgeClass,
  priorityLabel,
  statusBadgeClass,
  statusLabel,
} from "./styles";
import { Metric, OutcomeRow } from "../../../components/data-display";

export function AlertDetailPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = (en: string, ar: string) => (isRtl ? ar : en);
  const { alert, setStatus } = useAlertDetail();

  const meta = categoryMeta[alert.category];
  const Icon = meta.icon;
  const isResolved = alert.status === "resolved";
  const canResolve = canMarkResolved(alert);

  function moduleLabel(value: string): string {
    const map: Record<string, string> = {
      SKUs: t("SKUs", "الأصناف"),
      "Kitchen Dispatch Queue": t("Kitchen Dispatch Queue", "قائمة صرف المطبخ"),
      "Inventory Adjustment": t("Inventory Adjustment", "تسوية المخزون"),
      "Goods Receipts": t("Goods Receipts", "استلام البضاعة"),
      "Branch Direct Distribution": t("Branch Direct Distribution", "التوزيع المباشر للفروع"),
    };
    return map[value] ?? value;
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", categoryIconClass(meta.tone))}>
            <Icon className="size-5" />
          </div>
          <div>
            <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{detailCategoryLabel(alert.category, isRtl)}</h1>
              <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(alert.priority))}>
                <Flag className="me-1 size-3" />
                {priorityLabel(alert.priority, t)}
              </Badge>
              <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(alert.status))}>
                {statusLabel(alert.status, t)}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="font-mono font-semibold">{alert.alertId}</span>
              {" · "}
              {t("Created", "تم الإنشاء")} {alert.createdAt}
              {" · "}
              {t("Linked module:", "الوحدة المرتبطة:")} {moduleLabel(alert.linkedModule)}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/alerts-monitoring">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Alerts", "العودة إلى التنبيهات")}
            </a>
          </Button>
          <Button size="sm" asChild>
            <a href={alert.linkedHref}>
              <ExternalLink className="size-3.5" />
              {t("Open linked record", "فتح السجل المرتبط")}
            </a>
          </Button>
        </div>
      </div>

      {alert.priority === "Critical" && !isResolved ? (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <ShieldAlert className="size-4" />
          <AlertTitle>{t("Critical alert", "تنبيه حرج")}</AlertTitle>
          <AlertDescription>{t("Acknowledge and take action immediately — this alert blocks downstream workflows.", "اعتمد هذا التنبيه واتخذ الإجراء فورا — يعطل سير العمل التالي.")}</AlertDescription>
        </Alert>
      ) : null}
      {alert.status === "snoozed" ? (
        <Alert className="border-border bg-muted/40">
          <BellOff className="size-4" />
          <AlertTitle>{t("Snoozed", "مؤجل")}</AlertTitle>
          <AlertDescription>{t("This alert is snoozed. It will reappear automatically when the snooze window ends.", "هذا التنبيه مؤجل وسيظهر تلقائيا عند انتهاء فترة التأجيل.")}</AlertDescription>
        </Alert>
      ) : null}
      {isResolved ? (
        <Alert className="border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{t("Resolved", "تم الحل")}</AlertTitle>
          <AlertDescription>{t("This alert has been marked resolved. No further action is required.", "تم وضع علامة على هذا التنبيه كمحلول. لا حاجة لأي إجراء آخر.")}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <BadgeAlert className="size-4 text-muted-foreground" />
                {t("Alert Detail", "تفاصيل التنبيه")}
              </CardTitle>
              <CardDescription className="text-xs">{t("Why this alert fired and what it points to.", "سبب إصدار هذا التنبيه والكيان الذي يشير إليه.")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <OutcomeRow icon={AlertCircle} label={t("Trigger reason", "سبب التنبيه")} value={alert.triggerReason} />

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Metric icon={PackageSearch} label={t("Related entity", "الكيان المرتبط")} value={alert.affectedEntity} />
                <Metric icon={MapPin} label={t("Location", "الموقع")} value={alert.location} />
                <Metric icon={ReceiptText} label={t("Linked record", "السجل المرتبط")} value={alert.linkedRecord} />
                <Metric icon={SlidersHorizontal} label={alert.currentValueLabel} value={alert.currentValue} tone="warning" />
                <Metric icon={Target} label={alert.thresholdLabel} value={alert.threshold} />
                <Metric icon={Clock} label={t("Created time", "وقت الإنشاء")} value={alert.createdAt} />
              </div>

              <OutcomeRow icon={ShieldAlert} label={t("Business impact", "الأثر التشغيلي")} value={alert.businessImpact} />
            </CardContent>
          </Card>

          {alert.category === "LOW_STOCK" ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <AlertTriangle className="size-4 text-yellow-700 dark:text-yellow-400" />
                  {t("Low Stock Details", "تفاصيل المخزون المنخفض")}
                </CardTitle>
                <CardDescription className="text-xs">{t("Current stock versus the 5,000 g reorder threshold for this SKU.", "المخزون الحالي مقابل عتبة إعادة الطلب 5,000 جرام لهذا الصنف.")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Metric icon={PackageSearch} label={t("Related SKU", "الصنف المرتبط")} value={alert.sku} />
                  <Metric icon={SlidersHorizontal} label={t("Current stock", "المخزون الحالي")} value={alert.currentValue} tone="warning" />
                  <Metric icon={Target} label={t("Threshold", "العتبة")} value={alert.threshold} />
                </div>
                <Button className="w-full gap-1.5 sm:w-auto">
                  <Mail className="size-3.5" />
                  {t("Forward to Purchasing", "تحويل إلى المشتريات")}
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {alert.category === "NEAR_EXPIRY" || alert.category === "EXPIRED" ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Calendar className={cn("size-4", alert.category === "EXPIRED" ? "text-red-700 dark:text-red-400" : "text-yellow-700 dark:text-yellow-400")} />
                  {alert.category === "EXPIRED" ? t("Expired Batch Details", "تفاصيل الدفعة المنتهية") : t("Near-Expiry Batch Details", "تفاصيل الدفعة قرب الصلاحية")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {alert.category === "EXPIRED"
                    ? t("Quarantine the batch and create an adjustment to remove expired stock.", "ضع الدفعة في الحجر وأنشئ تسوية لإزالة المخزون المنتهي.")
                    : t("Prioritise FEFO dispatch to clear stock before expiry.", "إعطاء الأولوية للصرف بنظام FEFO قبل انتهاء الصلاحية.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Metric icon={ReceiptText} label={t("Batch ID", "رقم الدفعة")} value={alert.batchId ?? "—"} />
                  <Metric icon={Calendar} label={t("Expiry date", "تاريخ الصلاحية")} value={alert.expiryDate ?? "—"} tone={alert.category === "EXPIRED" ? "danger" : "warning"} />
                  <Metric icon={PackageSearch} label={t("Remaining quantity", "الكمية المتبقية")} value={alert.remainingQuantity ?? "—"} tone={alert.category === "EXPIRED" ? "danger" : "warning"} />
                </div>
                <Button className="w-full gap-1.5 sm:w-auto" asChild>
                  <a href="/dashboard/inventory/inventory-adjustment">
                    <SlidersHorizontal className="size-3.5" />
                    {t("Create Adjustment", "إنشاء تسوية")}
                  </a>
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {alert.category === "WAC_SPIKE" ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <TrendingUp className="size-4 text-yellow-700 dark:text-yellow-400" />
                  {t("WAC Price Spike Details", "تفاصيل ارتفاع سعر WAC")}
                </CardTitle>
                <CardDescription className="text-xs">{t("Compare the new WAC against the 30-day average and decide whether to push.", "قارن WAC الجديد بمتوسط 30 يوما وقرر ما إذا كان سيتم الترحيل.")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Metric icon={ReceiptText} label={t("Old WAC", "WAC القديم")} value={alert.oldWac != null ? `SAR ${alert.oldWac.toFixed(2)}` : "—"} />
                  <Metric icon={ReceiptText} label={t("New WAC", "WAC الجديد")} value={alert.newWac != null ? `SAR ${alert.newWac.toFixed(2)}` : "—"} tone="warning" />
                  <Metric icon={Target} label={t("30-day average", "متوسط 30 يوما")} value={alert.thirtyDayAvgWac != null ? `SAR ${alert.thirtyDayAvgWac.toFixed(2)}` : "—"} />
                  <Metric icon={TrendingUp} label={t("% increase", "نسبة الزيادة")} value={alert.wacPercentIncrease != null ? `+${alert.wacPercentIncrease.toFixed(1)}%` : "—"} tone="danger" />
                </div>
                <Button className="w-full gap-1.5 sm:w-auto" asChild>
                  <a href="/dashboard/inventory/goods-receipts/saved">
                    <ReceiptText className="size-3.5" />
                    {t("Review Receipt", "مراجعة الاستلام")}
                  </a>
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {alert.category === "DELIVERY_PARTIAL_48H" || alert.category === "DELIVERY_EXCEPTION" ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Truck className="size-4 text-red-700 dark:text-red-400" />
                  {alert.category === "DELIVERY_PARTIAL_48H" ? t("Partial Delivery >48h Details", "تفاصيل التوصيل الجزئي >48س") : t("Delivery Exception Details", "تفاصيل استثناء التوصيل")}
                </CardTitle>
                <CardDescription className="text-xs">{t("Reconcile the remaining balance against the delivery ledger.", "تسوية الرصيد المتبقي مقابل دفتر التسليم.")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Metric icon={ReceiptText} label={t("Request ID", "رقم الطلب")} value={alert.requestId ?? "—"} />
                  <Metric icon={PackageSearch} label={t("Approved quantity", "الكمية المعتمدة")} value={alert.approvedQuantity ?? "—"} />
                  <Metric icon={Truck} label={t("Dispatched quantity", "الكمية المصروفة")} value={alert.dispatchedQuantity ?? "—"} />
                  <Metric icon={ClipboardCheck} label={t("Received quantity", "الكمية المستلمة")} value={alert.receivedQuantity ?? "—"} />
                  <Metric icon={SlidersHorizontal} label={t("Remaining balance", "الرصيد المتبقي")} value={alert.remainingBalance ?? "—"} tone="warning" />
                  <Metric icon={Clock} label={t("Age", "العمر")} value={alert.ageHours != null ? `${alert.ageHours} h` : "—"} tone={alert.ageHours && alert.ageHours > 48 ? "danger" : "warning"} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button className="gap-1.5" asChild>
                    <a href={alert.linkedHref}>
                      <BookOpen className="size-3.5" />
                      {t("Open Delivery Ledger", "فتح دفتر التسليم")}
                    </a>
                  </Button>
                  <Button variant="outline" className="gap-1.5" onClick={() => setStatus("resolved")} disabled={!canResolve}>
                    <ShieldAlert className="size-3.5" />
                    {t("Escalate to GM", "تصعيد إلى المدير العام")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {alert.category === "FINANCE_PUSH_FAILURE" ? (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <AlertCircle className="size-4 text-red-700 dark:text-red-400" />
                  {t("Finance Push Failure Details", "تفاصيل فشل الدفع المالي")}
                </CardTitle>
                <CardDescription className="text-xs">{t("Review the failing record and decide whether to retry or escalate.", "راجع السجل الفاشل وقرر إعادة المحاولة أو التصعيد.")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Metric icon={ReceiptText} label={t("Failed record type", "نوع السجل الفاشل")} value={alert.failedRecordType ?? "—"} />
                  <Metric icon={ReceiptText} label={t("Record ID", "رقم السجل")} value={alert.failedRecord ?? "—"} tone="danger" />
                  <Metric icon={TrendingUp} label={t("Retry count", "عدد المحاولات")} value={alert.retryCount ?? 0} tone="danger" />
                </div>
                <OutcomeRow icon={AlertCircle} label={t("Error message", "رسالة الخطأ")} value={alert.errorMessage ?? t("No error message captured.", "لا توجد رسالة خطأ.")} />
                <Button className="w-full gap-1.5 sm:w-auto" asChild>
                  <a href={alert.linkedHref}>
                    <ExternalLink className="size-3.5" />
                    {t("View Document", "عرض المستند")}
                  </a>
                </Button>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <SlidersHorizontal className="size-4 text-muted-foreground" />
                {t("Actions", "الإجراءات")}
              </CardTitle>
              <CardDescription className="text-xs">{t("Available actions for this alert.", "اتخذ الإجراء التالي لهذا التنبيه.")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
                <Button className="gap-1.5" disabled={isResolved || alert.status === "active"} onClick={() => setStatus("active")}>
                  <CheckCircle2 className="size-3.5" />
                  {t("Acknowledge", "اعتماد")}
                </Button>
                <Button variant="outline" className="gap-1.5" asChild>
                  <a href={alert.linkedHref}>
                    <ArrowUpRight className="size-3.5" />
                    {t("Open linked record", "فتح السجل المرتبط")}
                  </a>
                </Button>
                {alert.category === "LOW_STOCK" ? (
                  <Button variant="outline" className="gap-1.5">
                    <Mail className="size-3.5" />
                    {t("Forward to Purchasing", "تحويل إلى المشتريات")}
                  </Button>
                ) : null}
                <Button variant="outline" className="gap-1.5" disabled={isResolved}>
                  <ShieldAlert className="size-3.5" />
                  {t("Escalate to GM", "تصعيد إلى المدير العام")}
                </Button>
                <Button variant="outline" className="gap-1.5 sm:ms-auto" disabled={!canResolve} onClick={() => setStatus("resolved")}>
                  <CheckCircle2 className="size-3.5" />
                  {t("Mark resolved", "وضع علامة كمحلول")}
                </Button>
              </div>
              {!canResolve && !isResolved ? (
                <p className="text-[11px] text-muted-foreground">
                  {alert.category === "FINANCE_PUSH_FAILURE"
                    ? t("Retry the push at least once before marking resolved.", "أعد محاولة الترحيل مرة واحدة على الأقل قبل وضع علامة كمحلول.")
                    : alert.category === "DELIVERY_PARTIAL_48H" || alert.category === "DELIVERY_EXCEPTION"
                    ? t("Reconcile the delivery to zero remaining before marking resolved.", "قم بتسوية التوصيل إلى صفر متبقي قبل وضع علامة كمحلول.")
                    : t("Acknowledge the alert first.", "اعتمد التنبيه أولا.")}
                </p>
              ) : null}
            </CardContent>
          </Card>
      </div>
    </div>
  );
}
