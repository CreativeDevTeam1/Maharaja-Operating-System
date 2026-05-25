"use client"

import * as React from "react"
import {
  AlertCircle,
  AlertOctagon,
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
  FileWarning,
  Flag,
  Mail,
  MapPin,
  PackageSearch,
  ReceiptText,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Truck,
} from "lucide-react"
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
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

type AlertCategory =
  | "LOW_STOCK"
  | "NEAR_EXPIRY"
  | "EXPIRED"
  | "WAC_SPIKE"
  | "DELIVERY_PARTIAL_48H"
  | "DELIVERY_EXCEPTION"
  | "FINANCE_PUSH_FAILURE"

type AlertPriority = "Critical" | "High" | "Normal" | "Low"
type AlertStatus = "unread" | "active" | "resolved" | "snoozed"

type AlertRow = {
  alertId: string
  category: AlertCategory
  priority: AlertPriority
  status: AlertStatus
  sku: string
  location: string
  message: string
  createdAt: string
  linkedRecord: string
  linkedHref: string
  linkedModule: string
  triggerReason: string
  recommendedAction: string
  businessImpact: string
  currentValueLabel: string
  currentValue: string
  thresholdLabel: string
  threshold: string
  affectedEntity: string
  oldWac?: number
  newWac?: number
  thirtyDayAvgWac?: number
  wacPercentIncrease?: number
  batchId?: string
  expiryDate?: string
  remainingQuantity?: string
  requestId?: string
  approvedQuantity?: string
  dispatchedQuantity?: string
  receivedQuantity?: string
  remainingBalance?: string
  ageHours?: number
  failedRecord?: string
  failedRecordType?: string
  errorMessage?: string
  retryCount?: number
}

const fallbackAlert: AlertRow = {
  alertId: "ALT-7099",
  category: "NEAR_EXPIRY",
  priority: "High",
  status: "active",
  sku: "Heavy Cream · 1L",
  location: "Main Inventory",
  message: "Batch B-3398 expires in 12 days — FEFO dispatch recommended.",
  createdAt: "25/05/2026, 08:45",
  linkedRecord: "Batch B-3398",
  linkedHref: "/dashboard/inventory/kitchen-dispatch-queue",
  linkedModule: "Kitchen Dispatch Queue",
  triggerReason: "Batch B-3398 is within the 14-day near-expiry window.",
  recommendedAction: "Prioritise dispatch of B-3398 via FEFO before newer batches.",
  businessImpact: "8,400 g of inventory at risk of write-off if not dispatched within the FEFO window.",
  currentValueLabel: "Days to expiry",
  currentValue: "12 days",
  thresholdLabel: "Near-expiry window",
  threshold: "14 days",
  affectedEntity: "Batch B-3398 · 8,400 g remaining",
  batchId: "B-3398",
  expiryDate: "2026-06-06",
  remainingQuantity: "8,400 g",
}

const categoryMeta: Record<
  AlertCategory,
  {
    en: string
    ar: string
    icon: React.ElementType
    tone: "warning" | "danger" | "info"
  }
> = {
  LOW_STOCK: { en: "Low stock", ar: "مخزون منخفض", icon: AlertTriangle, tone: "warning" },
  NEAR_EXPIRY: { en: "Near-expiry batch", ar: "دفعة قرب الصلاحية", icon: Calendar, tone: "warning" },
  EXPIRED: { en: "Expired batch", ar: "دفعة منتهية الصلاحية", icon: AlertOctagon, tone: "danger" },
  WAC_SPIKE: { en: "WAC price spike", ar: "ارتفاع سعر WAC", icon: TrendingUp, tone: "warning" },
  DELIVERY_PARTIAL_48H: { en: "Partial delivery >48h", ar: "توصيل جزئي >48س", icon: Clock, tone: "danger" },
  DELIVERY_EXCEPTION: { en: "Delivery exception", ar: "استثناء توصيل", icon: FileWarning, tone: "danger" },
  FINANCE_PUSH_FAILURE: { en: "Finance push failure", ar: "فشل الدفع المالي", icon: AlertCircle, tone: "danger" },
}

function priorityBadgeClass(priority: AlertPriority) {
  if (priority === "Critical") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
  if (priority === "High") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
  if (priority === "Low") return "border-border bg-muted text-muted-foreground"
  return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400"
}

function statusBadgeClass(status: AlertStatus) {
  if (status === "unread") return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400"
  if (status === "active") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
  if (status === "snoozed") return "border-border bg-muted text-muted-foreground"
  return "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
}

function categoryIconClass(tone: "warning" | "danger" | "info") {
  if (tone === "danger") return "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400"
  if (tone === "warning") return "bg-yellow-500/10 text-yellow-700 ring-yellow-500/20 dark:text-yellow-400"
  return "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400"
}

function Metric({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: React.ElementType
  label: string
  value: React.ReactNode
  tone?: "default" | "success" | "warning" | "danger" | "info"
}) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md",
            tone === "success" && "bg-green-500/10 text-green-700 dark:text-green-400",
            tone === "warning" && "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
            tone === "danger" && "bg-red-500/10 text-red-700 dark:text-red-400",
            tone === "info" && "bg-blue-500/10 text-blue-700 dark:text-blue-400",
            tone === "default" && "bg-background text-muted-foreground",
          )}
        >
          <Icon className="size-3.5" />
        </span>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
      <div className="mt-3 break-words font-mono text-sm font-semibold tabular-nums text-foreground">
        {value}
      </div>
    </div>
  )
}

function OutcomeRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <div className="mt-0.5 break-words text-xs text-muted-foreground">{value}</div>
      </div>
    </div>
  )
}

export default function AlertDetailPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [alertItem, setAlertItem] = React.useState<AlertRow>(fallbackAlert)

  React.useEffect(() => {
    if (typeof window === "undefined") return
    const stored = sessionStorage.getItem("maharaja_selected_alert")
    if (!stored) return
    try {
      setAlertItem(JSON.parse(stored) as AlertRow)
    } catch {
      setAlertItem(fallbackAlert)
    }
  }, [])

  function persist(next: AlertRow) {
    setAlertItem(next)
    if (typeof window !== "undefined") {
      sessionStorage.setItem("maharaja_selected_alert", JSON.stringify(next))
    }
  }

  function setStatus(next: AlertStatus) {
    persist({ ...alertItem, status: next })
  }

  const meta = categoryMeta[alertItem.category]
  const Icon = meta.icon
  const isResolved = alertItem.status === "resolved"

  // Resolve validity rules: only allow Mark resolved for finance push failure if retryCount > 0,
  // for delivery exception/partial only if remainingBalance is "0 g" or category-specific cleared state.
  const canMarkResolved = (() => {
    if (isResolved) return false
    if (alertItem.category === "FINANCE_PUSH_FAILURE") {
      return (alertItem.retryCount ?? 0) > 0
    }
    if (
      alertItem.category === "DELIVERY_PARTIAL_48H" ||
      alertItem.category === "DELIVERY_EXCEPTION"
    ) {
      return alertItem.remainingBalance === "0 g" || alertItem.status === "active"
    }
    if (alertItem.category === "LOW_STOCK") {
      return alertItem.status === "active" || alertItem.status === "snoozed"
    }
    return alertItem.status === "active" || alertItem.status === "snoozed"
  })()

  function priorityLabel(value: AlertPriority) {
    if (value === "Critical") return t("Critical", "حرجة")
    if (value === "High") return t("High", "عالية")
    if (value === "Low") return t("Low", "منخفضة")
    return t("Normal", "عادية")
  }

  function statusLabel(value: AlertStatus) {
    if (value === "unread") return t("Unread", "غير مقروء")
    if (value === "active") return t("Active", "نشط")
    if (value === "resolved") return t("Resolved", "تم الحل")
    return t("Snoozed", "مؤجل")
  }

  function categoryLabel(value: AlertCategory) {
    return isRtl ? categoryMeta[value].ar : categoryMeta[value].en
  }

  function moduleLabel(value: string) {
    const map: Record<string, string> = {
      SKUs: t("SKUs", "الأصناف"),
      "Kitchen Dispatch Queue": t("Kitchen Dispatch Queue", "قائمة صرف المطبخ"),
      "Inventory Adjustment": t("Inventory Adjustment", "تسوية المخزون"),
      "Goods Receipts": t("Goods Receipts", "استلام البضاعة"),
      "Branch Direct Distribution": t("Branch Direct Distribution", "التوزيع المباشر للفروع"),
    }
    return map[value] ?? value
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
              categoryIconClass(meta.tone),
            )}
          >
            <Icon className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {categoryLabel(alertItem.category)}
              </h1>
              <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(alertItem.priority))}>
                <Flag className="me-1 size-3" />
                {priorityLabel(alertItem.priority)}
              </Badge>
              <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(alertItem.status))}>
                {statusLabel(alertItem.status)}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="font-mono font-semibold">{alertItem.alertId}</span>
              {" · "}
              {t("Created", "تم الإنشاء")} {alertItem.createdAt}
              {" · "}
              {t("Linked module:", "الوحدة المرتبطة:")} {moduleLabel(alertItem.linkedModule)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/alerts-monitoring">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Alerts", "العودة إلى التنبيهات")}
            </a>
          </Button>
          <Button size="sm" asChild>
            <a href={alertItem.linkedHref}>
              <ExternalLink className="size-3.5" />
              {t("Open linked record", "فتح السجل المرتبط")}
            </a>
          </Button>
        </div>
      </div>

      {/* Status banner */}
      {alertItem.priority === "Critical" && !isResolved && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <ShieldAlert className="size-4" />
          <AlertTitle>{t("Critical alert", "تنبيه حرج")}</AlertTitle>
          <AlertDescription>
            {t(
              "Acknowledge and take action immediately — this alert blocks downstream workflows.",
              "اعتمد هذا التنبيه واتخذ الإجراء فورا — يعطل سير العمل التالي.",
            )}
          </AlertDescription>
        </Alert>
      )}
      {alertItem.status === "snoozed" && (
        <Alert className="border-border bg-muted/40">
          <BellOff className="size-4" />
          <AlertTitle>{t("Snoozed", "مؤجل")}</AlertTitle>
          <AlertDescription>
            {t("This alert is snoozed. It will reappear automatically when the snooze window ends.", "هذا التنبيه مؤجل وسيظهر تلقائيا عند انتهاء فترة التأجيل.")}
          </AlertDescription>
        </Alert>
      )}
      {isResolved && (
        <Alert className="border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{t("Resolved", "تم الحل")}</AlertTitle>
          <AlertDescription>
            {t("This alert has been marked resolved. No further action is required.", "تم وضع علامة على هذا التنبيه كمحلول. لا حاجة لأي إجراء آخر.")}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {/* Alert detail */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <BadgeAlert className="size-4 text-muted-foreground" />
                {t("Alert Detail", "تفاصيل التنبيه")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Why this alert fired and what it points to.", "سبب إصدار هذا التنبيه والكيان الذي يشير إليه.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <OutcomeRow icon={AlertCircle} label={t("Trigger reason", "سبب التنبيه")} value={alertItem.triggerReason} />

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Metric icon={PackageSearch} label={t("Related entity", "الكيان المرتبط")} value={alertItem.affectedEntity} />
                <Metric icon={MapPin} label={t("Location", "الموقع")} value={alertItem.location} />
                <Metric icon={ReceiptText} label={t("Linked record", "السجل المرتبط")} value={alertItem.linkedRecord} />
                <Metric icon={SlidersHorizontal} label={alertItem.currentValueLabel} value={alertItem.currentValue} tone="warning" />
                <Metric icon={Target} label={alertItem.thresholdLabel} value={alertItem.threshold} />
                <Metric icon={Clock} label={t("Created time", "وقت الإنشاء")} value={alertItem.createdAt} />
              </div>

              <OutcomeRow icon={ShieldAlert} label={t("Business impact", "الأثر التشغيلي")} value={alertItem.businessImpact} />
              <OutcomeRow icon={Sparkles} label={t("Recommended action", "الإجراء الموصى به")} value={alertItem.recommendedAction} />
            </CardContent>
          </Card>

          {/* Type-specific content */}
          {alertItem.category === "LOW_STOCK" && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <AlertTriangle className="size-4 text-yellow-700 dark:text-yellow-400" />
                  {t("Low Stock Details", "تفاصيل المخزون المنخفض")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t("Current stock versus the 5,000 g reorder threshold for this SKU.", "المخزون الحالي مقابل عتبة إعادة الطلب 5,000 جرام لهذا الصنف.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Metric icon={PackageSearch} label={t("Related SKU", "الصنف المرتبط")} value={alertItem.sku} />
                  <Metric icon={SlidersHorizontal} label={t("Current stock", "المخزون الحالي")} value={alertItem.currentValue} tone="warning" />
                  <Metric icon={Target} label={t("Threshold", "العتبة")} value={alertItem.threshold} />
                </div>
                <Button className="w-full gap-1.5 sm:w-auto">
                  <Mail className="size-3.5" />
                  {t("Forward to Purchasing", "تحويل إلى المشتريات")}
                </Button>
              </CardContent>
            </Card>
          )}

          {(alertItem.category === "NEAR_EXPIRY" || alertItem.category === "EXPIRED") && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Calendar className={cn("size-4", alertItem.category === "EXPIRED" ? "text-red-700 dark:text-red-400" : "text-yellow-700 dark:text-yellow-400")} />
                  {alertItem.category === "EXPIRED"
                    ? t("Expired Batch Details", "تفاصيل الدفعة المنتهية")
                    : t("Near-Expiry Batch Details", "تفاصيل الدفعة قرب الصلاحية")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {alertItem.category === "EXPIRED"
                    ? t("Quarantine the batch and create an adjustment to remove expired stock.", "ضع الدفعة في الحجر وأنشئ تسوية لإزالة المخزون المنتهي.")
                    : t("Prioritise FEFO dispatch to clear stock before expiry.", "إعطاء الأولوية للصرف بنظام FEFO قبل انتهاء الصلاحية.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Metric icon={ReceiptText} label={t("Batch ID", "رقم الدفعة")} value={alertItem.batchId ?? "—"} />
                  <Metric
                    icon={Calendar}
                    label={t("Expiry date", "تاريخ الصلاحية")}
                    value={alertItem.expiryDate ?? "—"}
                    tone={alertItem.category === "EXPIRED" ? "danger" : "warning"}
                  />
                  <Metric
                    icon={PackageSearch}
                    label={t("Remaining quantity", "الكمية المتبقية")}
                    value={alertItem.remainingQuantity ?? "—"}
                    tone={alertItem.category === "EXPIRED" ? "danger" : "warning"}
                  />
                </div>
                <Button className="w-full gap-1.5 sm:w-auto" asChild>
                  <a href="/dashboard/inventory/inventory-adjustment">
                    <SlidersHorizontal className="size-3.5" />
                    {t("Create Adjustment", "إنشاء تسوية")}
                  </a>
                </Button>
              </CardContent>
            </Card>
          )}

          {alertItem.category === "WAC_SPIKE" && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <TrendingUp className="size-4 text-yellow-700 dark:text-yellow-400" />
                  {t("WAC Price Spike Details", "تفاصيل ارتفاع سعر WAC")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t("Compare the new WAC against the 30-day average and decide whether to push.", "قارن WAC الجديد بمتوسط 30 يوما وقرر ما إذا كان سيتم الترحيل.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Metric
                    icon={ReceiptText}
                    label={t("Old WAC", "WAC القديم")}
                    value={alertItem.oldWac != null ? `SAR ${alertItem.oldWac.toFixed(2)}` : "—"}
                  />
                  <Metric
                    icon={ReceiptText}
                    label={t("New WAC", "WAC الجديد")}
                    value={alertItem.newWac != null ? `SAR ${alertItem.newWac.toFixed(2)}` : "—"}
                    tone="warning"
                  />
                  <Metric
                    icon={Target}
                    label={t("30-day average", "متوسط 30 يوما")}
                    value={alertItem.thirtyDayAvgWac != null ? `SAR ${alertItem.thirtyDayAvgWac.toFixed(2)}` : "—"}
                  />
                  <Metric
                    icon={TrendingUp}
                    label={t("% increase", "نسبة الزيادة")}
                    value={alertItem.wacPercentIncrease != null ? `+${alertItem.wacPercentIncrease.toFixed(1)}%` : "—"}
                    tone="danger"
                  />
                </div>
                <Button className="w-full gap-1.5 sm:w-auto" asChild>
                  <a href="/dashboard/inventory/goods-receipts/saved">
                    <ReceiptText className="size-3.5" />
                    {t("Review Receipt", "مراجعة الاستلام")}
                  </a>
                </Button>
              </CardContent>
            </Card>
          )}

          {(alertItem.category === "DELIVERY_PARTIAL_48H" || alertItem.category === "DELIVERY_EXCEPTION") && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Truck className="size-4 text-red-700 dark:text-red-400" />
                  {alertItem.category === "DELIVERY_PARTIAL_48H"
                    ? t("Partial Delivery >48h Details", "تفاصيل التوصيل الجزئي >48س")
                    : t("Delivery Exception Details", "تفاصيل استثناء التوصيل")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t("Reconcile the remaining balance against the delivery ledger.", "تسوية الرصيد المتبقي مقابل دفتر التسليم.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Metric icon={ReceiptText} label={t("Request ID", "رقم الطلب")} value={alertItem.requestId ?? "—"} />
                  <Metric icon={PackageSearch} label={t("Approved quantity", "الكمية المعتمدة")} value={alertItem.approvedQuantity ?? "—"} />
                  <Metric icon={Truck} label={t("Dispatched quantity", "الكمية المصروفة")} value={alertItem.dispatchedQuantity ?? "—"} />
                  <Metric icon={ClipboardCheck} label={t("Received quantity", "الكمية المستلمة")} value={alertItem.receivedQuantity ?? "—"} />
                  <Metric
                    icon={SlidersHorizontal}
                    label={t("Remaining balance", "الرصيد المتبقي")}
                    value={alertItem.remainingBalance ?? "—"}
                    tone="warning"
                  />
                  <Metric
                    icon={Clock}
                    label={t("Age", "العمر")}
                    value={alertItem.ageHours != null ? `${alertItem.ageHours} h` : "—"}
                    tone={alertItem.ageHours && alertItem.ageHours > 48 ? "danger" : "warning"}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button className="gap-1.5" asChild>
                    <a href={alertItem.linkedHref}>
                      <BookOpen className="size-3.5" />
                      {t("Open Delivery Ledger", "فتح دفتر التسليم")}
                    </a>
                  </Button>
                  <Button variant="outline" className="gap-1.5" onClick={() => setStatus("resolved")} disabled={!canMarkResolved}>
                    <ShieldAlert className="size-3.5" />
                    {t("Escalate to GM", "تصعيد إلى المدير العام")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {alertItem.category === "FINANCE_PUSH_FAILURE" && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <AlertCircle className="size-4 text-red-700 dark:text-red-400" />
                  {t("Finance Push Failure Details", "تفاصيل فشل الدفع المالي")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t("Review the failing record and decide whether to retry or escalate.", "راجع السجل الفاشل وقرر إعادة المحاولة أو التصعيد.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Metric icon={ReceiptText} label={t("Failed record type", "نوع السجل الفاشل")} value={alertItem.failedRecordType ?? "—"} />
                  <Metric icon={ReceiptText} label={t("Record ID", "رقم السجل")} value={alertItem.failedRecord ?? "—"} tone="danger" />
                  <Metric icon={TrendingUp} label={t("Retry count", "عدد المحاولات")} value={alertItem.retryCount ?? 0} tone="danger" />
                </div>
                <OutcomeRow
                  icon={AlertCircle}
                  label={t("Error message", "رسالة الخطأ")}
                  value={alertItem.errorMessage ?? t("No error message captured.", "لا توجد رسالة خطأ.")}
                />
                <Button className="w-full gap-1.5 sm:w-auto" asChild>
                  <a href={alertItem.linkedHref}>
                    <ExternalLink className="size-3.5" />
                    {t("View Document", "عرض المستند")}
                  </a>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Actions panel */}
        <div className="space-y-4">
          <Card className="xl:sticky xl:top-20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Sparkles className="size-4 text-muted-foreground" />
                {t("Actions", "الإجراءات")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Take the next step on this alert.", "اتخذ الإجراء التالي لهذا التنبيه.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Button
                className="w-full gap-1.5"
                disabled={isResolved || alertItem.status === "active"}
                onClick={() => setStatus("active")}
              >
                <CheckCircle2 className="size-3.5" />
                {t("Acknowledge", "اعتماد")}
              </Button>
              <Button
                variant="outline"
                className="w-full gap-1.5"
                disabled={isResolved}
                onClick={() => setStatus("snoozed")}
              >
                <BellOff className="size-3.5" />
                {t("Snooze 24h", "تأجيل 24 س")}
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href={alertItem.linkedHref}>
                  <ArrowUpRight className="size-3.5" />
                  {t("Open linked record", "فتح السجل المرتبط")}
                </a>
              </Button>
              {alertItem.category === "LOW_STOCK" && (
                <Button variant="outline" className="w-full gap-1.5">
                  <Mail className="size-3.5" />
                  {t("Forward to Purchasing", "تحويل إلى المشتريات")}
                </Button>
              )}
              <Button
                variant="outline"
                className="w-full gap-1.5"
                disabled={isResolved}
              >
                <ShieldAlert className="size-3.5" />
                {t("Escalate to GM", "تصعيد إلى المدير العام")}
              </Button>

              <Separator className="my-2" />

              <Button
                variant="outline"
                className="w-full gap-1.5"
                disabled={!canMarkResolved}
                onClick={() => setStatus("resolved")}
              >
                <CheckCircle2 className="size-3.5" />
                {t("Mark resolved", "وضع علامة كمحلول")}
              </Button>
              {!canMarkResolved && !isResolved && (
                <p className="text-[11px] text-muted-foreground">
                  {alertItem.category === "FINANCE_PUSH_FAILURE"
                    ? t("Retry the push at least once before marking resolved.", "أعد محاولة الترحيل مرة واحدة على الأقل قبل وضع علامة كمحلول.")
                    : (alertItem.category === "DELIVERY_PARTIAL_48H" || alertItem.category === "DELIVERY_EXCEPTION")
                      ? t("Reconcile the delivery to zero remaining before marking resolved.", "قم بتسوية التوصيل إلى صفر متبقي قبل وضع علامة كمحلول.")
                      : t("Acknowledge the alert first.", "اعتمد التنبيه أولا.")}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
