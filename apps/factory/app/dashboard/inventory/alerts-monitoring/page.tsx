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
  Clock,
  ExternalLink,
  FileWarning,
  Filter,
  Flag,
  Mail,
  MapPin,
  PackageSearch,
  ReceiptText,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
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
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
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
  // category-specific values used in detail panel
  currentValueLabel: string
  currentValue: string
  thresholdLabel: string
  threshold: string
  affectedEntity: string
  // optional extras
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

const fallbackRows: AlertRow[] = [
  {
    alertId: "ALT-7102",
    category: "LOW_STOCK",
    priority: "High",
    status: "unread",
    sku: "Olive Oil Extra Virgin · 5L",
    location: "Main Inventory",
    message: "Stock dropped below the 5,000 g reorder threshold.",
    createdAt: "25/05/2026, 09:12",
    linkedRecord: "SKU-OLV-EV-5L",
    linkedHref: "/dashboard/skus",
    linkedModule: "SKUs",
    triggerReason: "Current available stock crossed the 5,000 g reorder point for this SKU.",
    recommendedAction: "Forward to Purchasing to issue a replenishment order before Main Kitchen demand hits.",
    businessImpact: "Main Kitchen prep for the next 24 h is at risk if no replenishment lands in time.",
    currentValueLabel: "Current stock",
    currentValue: "3,200 g",
    thresholdLabel: "Reorder threshold",
    threshold: "5,000 g",
    affectedEntity: "SKU: Olive Oil Extra Virgin · 5L",
  },
  {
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
  },
  {
    alertId: "ALT-7095",
    category: "EXPIRED",
    priority: "Critical",
    status: "unread",
    sku: "Cream Cheese · 1kg",
    location: "Main Inventory",
    message: "Batch B-3318 has expired — quarantine and create adjustment.",
    createdAt: "25/05/2026, 07:30",
    linkedRecord: "Batch B-3318",
    linkedHref: "/dashboard/inventory/inventory-adjustment",
    linkedModule: "Inventory Adjustment",
    triggerReason: "Batch B-3318 passed its expiry date and is still showing stock on hand.",
    recommendedAction: "Open an EXPIRY adjustment to remove the expired stock and notify GM.",
    businessImpact: "12,000 g of unsellable stock must be written off and reconciled with finance.",
    currentValueLabel: "Expired by",
    currentValue: "3 days",
    thresholdLabel: "Allowed past expiry",
    threshold: "0 days",
    affectedEntity: "Batch B-3318 · 12,000 g remaining",
    batchId: "B-3318",
    expiryDate: "2026-05-22",
    remainingQuantity: "12,000 g",
  },
  {
    alertId: "ALT-7088",
    category: "WAC_SPIKE",
    priority: "High",
    status: "active",
    sku: "Saffron Strands · 10g",
    location: "Main Inventory",
    message: "WAC increased 18.4% versus the 30-day average.",
    createdAt: "24/05/2026, 16:22",
    linkedRecord: "GR-4421",
    linkedHref: "/dashboard/inventory/goods-receipts/saved",
    linkedModule: "Goods Receipts",
    triggerReason: "Latest goods receipt pushed WAC above the 10% spike threshold versus the 30-day average.",
    recommendedAction: "Review supplier pricing with Purchasing and confirm whether to push the new WAC to finance.",
    businessImpact: "Margin pressure on saffron-based recipes if elevated WAC sticks. Reprice review may be needed.",
    currentValueLabel: "New WAC",
    currentValue: "SAR 28.41",
    thresholdLabel: "30-day average WAC",
    threshold: "SAR 24.00",
    affectedEntity: "SKU: Saffron Strands · 10g",
    oldWac: 24.0,
    newWac: 28.41,
    thirtyDayAvgWac: 24.0,
    wacPercentIncrease: 18.4,
  },
  {
    alertId: "ALT-7081",
    category: "DELIVERY_PARTIAL_48H",
    priority: "Critical",
    status: "active",
    sku: "Mozzarella · 1kg",
    location: "Spices Kitchen",
    message: "Kitchen request KR-2025 partial for 55 h — 14,000 g remaining.",
    createdAt: "24/05/2026, 11:05",
    linkedRecord: "DL-2203",
    linkedHref: "/dashboard/inventory/kitchen-dispatch-queue",
    linkedModule: "Kitchen Dispatch Queue",
    triggerReason: "Dispatch was partially fulfilled and the remaining balance has been unaddressed for more than 48 hours.",
    recommendedAction: "Open the delivery ledger and complete the remaining balance, or open an exception.",
    businessImpact: "Spices Kitchen is short of mozzarella for tonight's prep window. Risk of menu shortfall.",
    currentValueLabel: "Remaining balance",
    currentValue: "14,000 g",
    thresholdLabel: "Age limit",
    threshold: "48 h",
    affectedEntity: "Delivery DL-2203 · Request KR-2025",
    requestId: "KR-2025",
    approvedQuantity: "56,000 g",
    dispatchedQuantity: "42,000 g",
    receivedQuantity: "42,000 g",
    remainingBalance: "14,000 g",
    ageHours: 55,
  },
  {
    alertId: "ALT-7076",
    category: "DELIVERY_EXCEPTION",
    priority: "High",
    status: "unread",
    sku: "Flour Type 55 · 25kg",
    location: "Main Kitchen",
    message: "Quantity variance reported on DL-2207 — branch confirmed short delivery.",
    createdAt: "24/05/2026, 09:48",
    linkedRecord: "DL-2207",
    linkedHref: "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result",
    linkedModule: "Branch Direct Distribution",
    triggerReason: "Receiving branch flagged a discrepancy versus the dispatched quantity.",
    recommendedAction: "Open the delivery ledger, reconcile the discrepancy, and escalate to GM if persistent.",
    businessImpact: "Branch Riyadh-01 is short on flour for tomorrow's bakery line. Reconciliation needed.",
    currentValueLabel: "Variance",
    currentValue: "-3,500 g",
    thresholdLabel: "Tolerance",
    threshold: "0 g",
    affectedEntity: "Delivery DL-2207 · Branch Riyadh-01",
    requestId: "BDD-1129",
    approvedQuantity: "50,000 g",
    dispatchedQuantity: "50,000 g",
    receivedQuantity: "46,500 g",
    remainingBalance: "3,500 g",
    ageHours: 26,
  },
  {
    alertId: "ALT-7070",
    category: "FINANCE_PUSH_FAILURE",
    priority: "Critical",
    status: "active",
    sku: "PurchaseInvoice INV-9913",
    location: "Finance Bridge",
    message: "Finance push failed 3 times — Gulf Supply Co. (SAR 18,640).",
    createdAt: "24/05/2026, 04:11",
    linkedRecord: "INV-9913",
    linkedHref: "/dashboard/inventory/goods-receipts/saved",
    linkedModule: "Goods Receipts",
    triggerReason: "Finance system returned a timeout error and the push has now failed three consecutive times.",
    recommendedAction: "Retry the finance push or escalate to GM if the upstream system is still failing.",
    businessImpact: "SAR 18,640 PurchaseInvoice not posted to finance. AP aging and supplier payment at risk.",
    currentValueLabel: "Failures",
    currentValue: "3",
    thresholdLabel: "Retry limit",
    threshold: "2",
    affectedEntity: "PurchaseInvoice INV-9913 · Gulf Supply Co.",
    failedRecord: "INV-9913",
    failedRecordType: "PurchaseInvoice",
    errorMessage: "Finance system timeout (504) after 30 s — gateway unavailable.",
    retryCount: 3,
  },
  {
    alertId: "ALT-7062",
    category: "LOW_STOCK",
    priority: "Critical",
    status: "unread",
    sku: "Yeast · 500g",
    location: "Main Inventory",
    message: "Stock at 2,000 g — below 5,000 g threshold for 9 h.",
    createdAt: "23/05/2026, 22:50",
    linkedRecord: "SKU-YST-500",
    linkedHref: "/dashboard/skus",
    linkedModule: "SKUs",
    triggerReason: "Stock has stayed below the reorder threshold for more than 8 hours without replenishment.",
    recommendedAction: "Forward to Purchasing immediately — Main Kitchen has a scheduled bake run tomorrow.",
    businessImpact: "Scheduled bake run tomorrow will fail without yeast. Direct production impact.",
    currentValueLabel: "Current stock",
    currentValue: "2,000 g",
    thresholdLabel: "Reorder threshold",
    threshold: "5,000 g",
    affectedEntity: "SKU: Yeast · 500g",
  },
  {
    alertId: "ALT-7055",
    category: "NEAR_EXPIRY",
    priority: "Normal",
    status: "snoozed",
    sku: "Butter · 500g",
    location: "Main Inventory",
    message: "Batch B-3405 expires in 18 days — within FEFO window.",
    createdAt: "23/05/2026, 17:14",
    linkedRecord: "Batch B-3405",
    linkedHref: "/dashboard/inventory/kitchen-dispatch-queue",
    linkedModule: "Kitchen Dispatch Queue",
    triggerReason: "Batch B-3405 is approaching its 21-day FEFO planning window.",
    recommendedAction: "Schedule FEFO dispatch and snooze for 24 h if not actionable yet.",
    businessImpact: "Low immediate risk. 16,000 g should clear naturally via FEFO if dispatched within the window.",
    currentValueLabel: "Days to expiry",
    currentValue: "18 days",
    thresholdLabel: "FEFO window",
    threshold: "21 days",
    affectedEntity: "Batch B-3405 · 16,000 g remaining",
    batchId: "B-3405",
    expiryDate: "2026-06-12",
    remainingQuantity: "16,000 g",
  },
  {
    alertId: "ALT-7041",
    category: "WAC_SPIKE",
    priority: "Normal",
    status: "resolved",
    sku: "Pistachios · 1kg",
    location: "Main Inventory",
    message: "WAC increased 11.2% — reviewed with Purchasing.",
    createdAt: "22/05/2026, 13:08",
    linkedRecord: "GR-4408",
    linkedHref: "/dashboard/inventory/goods-receipts/saved",
    linkedModule: "Goods Receipts",
    triggerReason: "WAC moved 11.2% above the 30-day average on the last receipt.",
    recommendedAction: "Marked resolved after Purchasing confirmed seasonal price update with supplier.",
    businessImpact: "Accepted as seasonal pricing. No menu reprice triggered.",
    currentValueLabel: "New WAC",
    currentValue: "SAR 75.62",
    thresholdLabel: "30-day average WAC",
    threshold: "SAR 68.00",
    affectedEntity: "SKU: Pistachios · 1kg",
    oldWac: 68.0,
    newWac: 75.62,
    thirtyDayAvgWac: 68.0,
    wacPercentIncrease: 11.2,
  },
  {
    alertId: "ALT-7029",
    category: "DELIVERY_EXCEPTION",
    priority: "Low",
    status: "resolved",
    sku: "Sugar · 25kg",
    location: "Main Kitchen",
    message: "Resolved after branch reconciliation on DL-2188.",
    createdAt: "21/05/2026, 19:30",
    linkedRecord: "DL-2188",
    linkedHref: "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result",
    linkedModule: "Branch Direct Distribution",
    triggerReason: "Initial branch confirmation flagged a 1,200 g variance, later reconciled.",
    recommendedAction: "Closed — no further action.",
    businessImpact: "No business impact. Variance reconciled to zero after branch recount.",
    currentValueLabel: "Variance",
    currentValue: "0 g",
    thresholdLabel: "Tolerance",
    threshold: "0 g",
    affectedEntity: "Delivery DL-2188 · Branch Riyadh-02",
    requestId: "BDD-1108",
    approvedQuantity: "75,000 g",
    dispatchedQuantity: "75,000 g",
    receivedQuantity: "75,000 g",
  },
]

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
  NEAR_EXPIRY: { en: "Near-expiry", ar: "قرب الصلاحية", icon: Calendar, tone: "warning" },
  EXPIRED: { en: "Expired", ar: "منتهية الصلاحية", icon: AlertOctagon, tone: "danger" },
  WAC_SPIKE: { en: "WAC price spike", ar: "ارتفاع سعر WAC", icon: TrendingUp, tone: "warning" },
  DELIVERY_PARTIAL_48H: { en: "Delivery partial >48h", ar: "توصيل جزئي >48س", icon: Clock, tone: "danger" },
  DELIVERY_EXCEPTION: { en: "Delivery exception", ar: "استثناء توصيل", icon: FileWarning, tone: "danger" },
  FINANCE_PUSH_FAILURE: { en: "Finance push failure", ar: "فشل الدفع المالي", icon: AlertCircle, tone: "danger" },
}

const allCategories: AlertCategory[] = [
  "LOW_STOCK",
  "NEAR_EXPIRY",
  "EXPIRED",
  "WAC_SPIKE",
  "DELIVERY_PARTIAL_48H",
  "DELIVERY_EXCEPTION",
  "FINANCE_PUSH_FAILURE",
]

function priorityClass(priority: AlertPriority) {
  if (priority === "Critical") return "text-red-700 dark:text-red-400"
  if (priority === "High") return "text-yellow-700 dark:text-yellow-400"
  if (priority === "Low") return "text-muted-foreground"
  return "text-foreground"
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

export default function AlertsMonitoringPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [category, setCategory] = React.useState<AlertCategory | "all">("all")
  const [priority, setPriority] = React.useState<AlertPriority | "all">("all")
  const [statusFilter, setStatusFilter] = React.useState<AlertStatus | "all">("all")
  const [location, setLocation] = React.useState("all")
  const [sku, setSku] = React.useState("")
  const [unreadOnly, setUnreadOnly] = React.useState(false)
  const [rows, setRows] = React.useState<AlertRow[]>(fallbackRows)
  const [selectedId, setSelectedId] = React.useState<string>(fallbackRows[0]?.alertId ?? "")

  React.useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const cat = params.get("category")
    if (cat && allCategories.includes(cat as AlertCategory)) {
      setCategory(cat as AlertCategory)
    }
  }, [])

  const locations = React.useMemo(() => {
    const set = new Set<string>()
    rows.forEach((row) => set.add(row.location))
    return Array.from(set)
  }, [rows])

  const filteredRows = React.useMemo(() => {
    return rows.filter((row) => {
      if (category !== "all" && row.category !== category) return false
      if (priority !== "all" && row.priority !== priority) return false
      if (statusFilter !== "all" && row.status !== statusFilter) return false
      if (location !== "all" && row.location !== location) return false
      if (unreadOnly && row.status !== "unread") return false
      if (sku.trim() && !row.sku.toLowerCase().includes(sku.trim().toLowerCase())) return false
      return true
    })
  }, [rows, category, priority, statusFilter, location, unreadOnly, sku])

  const selected = React.useMemo(
    () => filteredRows.find((row) => row.alertId === selectedId) ?? filteredRows[0] ?? rows[0],
    [filteredRows, selectedId, rows],
  )

  React.useEffect(() => {
    if (filteredRows.length === 0) return
    if (!filteredRows.find((row) => row.alertId === selectedId)) {
      setSelectedId(filteredRows[0].alertId)
    }
  }, [filteredRows, selectedId])

  const counts = React.useMemo(() => {
    const totals: Record<AlertCategory, number> = {
      LOW_STOCK: 0,
      NEAR_EXPIRY: 0,
      EXPIRED: 0,
      WAC_SPIKE: 0,
      DELIVERY_PARTIAL_48H: 0,
      DELIVERY_EXCEPTION: 0,
      FINANCE_PUSH_FAILURE: 0,
    }
    rows.forEach((row) => {
      if (row.status === "resolved") return
      totals[row.category] += 1
    })
    return totals
  }, [rows])

  const unreadCount = rows.filter((row) => row.status === "unread").length
  const criticalCount = rows.filter((row) => row.priority === "Critical" && row.status !== "resolved").length
  const activeCount = rows.filter((row) => row.status === "active" || row.status === "unread").length
  const resolvedCount = rows.filter((row) => row.status === "resolved").length

  function updateRowStatus(id: string, next: AlertStatus) {
    setRows((prev) => prev.map((row) => (row.alertId === id ? { ...row, status: next } : row)))
  }

  function openAlertDetail(row: AlertRow) {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("maharaja_selected_alert", JSON.stringify(row))
    }
    window.location.href = "/dashboard/inventory/alerts-monitoring/alert-detail"
  }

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

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-700 ring-1 ring-red-500/20 dark:text-red-400">
            <BadgeAlert className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Alerts & Monitoring", "التنبيهات والمراقبة")}
              </h1>
              <Badge
                variant="outline"
                className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400"
              >
                {t("Inventory Manager view", "عرض مدير المخزون")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Operational alerts requiring attention or follow-up across stock, expiry, WAC, delivery, and finance.",
                "تنبيهات تشغيلية تتطلب اهتماما أو متابعة عبر المخزون والصلاحية وWAC والتوصيل والمالية.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Inventory", "العودة إلى المخزون")}
            </a>
          </Button>
          <Button size="sm" disabled={unreadCount === 0} onClick={() => setRows((prev) => prev.map((row) => (row.status === "unread" ? { ...row, status: "active" } : row)))}>
            <CheckCircle2 className="size-3.5" />
            {t("Mark all read", "تعليم الكل كمقروء")}
          </Button>
        </div>
      </div>

      {criticalCount > 0 && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <ShieldAlert className="size-4" />
          <AlertTitle>{t("Critical alerts need attention", "هناك تنبيهات حرجة تتطلب اهتماما فوريا")}</AlertTitle>
          <AlertDescription>
            {t(
              `${criticalCount} critical alert${criticalCount === 1 ? "" : "s"} are unresolved — review and acknowledge before continuing other workflows.`,
              `${criticalCount} تنبيه حرج غير محلول — راجعها واعتمدها قبل متابعة المهام الأخرى.`,
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Unread", "غير مقروء")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-blue-700 dark:text-blue-400">
              {unreadCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Active", "نشط")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-yellow-700 dark:text-yellow-400">
              {activeCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Critical (open)", "حرجة (مفتوحة)")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">
              {criticalCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Resolved", "تم الحل")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-green-700 dark:text-green-400">
              {resolvedCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category chips */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Sparkles className="size-4 text-muted-foreground" />
            {t("Alert categories", "فئات التنبيهات")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Click a category to filter the list. Counts exclude resolved alerts.", "اضغط فئة لتصفية القائمة. الأعداد لا تشمل التنبيهات المغلقة.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
                category === "all"
                  ? "border-foreground/20 bg-foreground/5 text-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-muted/50",
              )}
            >
              <Filter className="size-3" />
              {t("All categories", "كل الفئات")}
              <span className="font-mono text-[11px] font-semibold tabular-nums">{rows.filter((r) => r.status !== "resolved").length}</span>
            </button>
            {allCategories.map((cat) => {
              const meta = categoryMeta[cat]
              const Icon = meta.icon
              const isActive = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
                    isActive
                      ? "border-foreground/20 bg-foreground/5 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-muted/50",
                  )}
                >
                  <span className={cn("flex size-5 items-center justify-center rounded-full ring-1", categoryIconClass(meta.tone))}>
                    <Icon className="size-3" />
                  </span>
                  {isRtl ? meta.ar : meta.en}
                  <span className="font-mono text-[11px] font-semibold tabular-nums">{counts[cat]}</span>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Filter className="size-4 text-muted-foreground" />
            {t("Filters", "الفلاتر")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Filter alerts by priority, SKU, location, or status.", "تصفية التنبيهات حسب الأولوية أو الصنف أو الموقع أو الحالة.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Priority", "الأولوية")}</Label>
              <Select value={priority} onValueChange={(value) => setPriority(value as AlertPriority | "all")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All priorities", "كل الأولويات")}</SelectItem>
                  <SelectItem value="Critical">{t("Critical", "حرجة")}</SelectItem>
                  <SelectItem value="High">{t("High", "عالية")}</SelectItem>
                  <SelectItem value="Normal">{t("Normal", "عادية")}</SelectItem>
                  <SelectItem value="Low">{t("Low", "منخفضة")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("SKU", "الصنف")}</Label>
              <div className="relative">
                <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={sku}
                  onChange={(event) => setSku(event.target.value)}
                  placeholder={t("Search SKU", "بحث عن صنف")}
                  className="ps-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Location", "الموقع")}</Label>
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All locations", "كل المواقع")}</SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Status", "الحالة")}</Label>
              <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as AlertStatus | "all")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                  <SelectItem value="unread">{t("Unread", "غير مقروء")}</SelectItem>
                  <SelectItem value="active">{t("Active", "نشط")}</SelectItem>
                  <SelectItem value="resolved">{t("Resolved", "تم الحل")}</SelectItem>
                  <SelectItem value="snoozed">{t("Snoozed", "مؤجل")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={unreadOnly} onCheckedChange={setUnreadOnly} />
              {t("Unread only", "غير المقروءة فقط")}
            </label>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Alert table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              <BadgeAlert className="size-4 text-muted-foreground" />
              {t("Alerts", "التنبيهات")}
            </CardTitle>
            <CardDescription className="text-xs">
              {t(
                `Showing ${filteredRows.length} of ${rows.length} alerts. Click a row to view its detail panel.`,
                `عرض ${filteredRows.length} من ${rows.length} تنبيها. اضغط على سطر لعرض لوحة التفاصيل.`,
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-24 ps-4">{t("Priority", "الأولوية")}</TableHead>
                    <TableHead className="min-w-40">{t("Alert type", "نوع التنبيه")}</TableHead>
                    <TableHead className="min-w-56">{t("SKU / related entity", "الصنف / الكيان")}</TableHead>
                    <TableHead className="min-w-32">{t("Location", "الموقع")}</TableHead>
                    <TableHead className="min-w-72">{t("Message", "الرسالة")}</TableHead>
                    <TableHead className="min-w-36">{t("Created time", "وقت الإنشاء")}</TableHead>
                    <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                    <TableHead className="min-w-32">{t("Linked record", "السجل المرتبط")}</TableHead>
                    <TableHead className="sticky end-0 z-20 min-w-60 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                      {t("Actions", "الإجراءات")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                        {t("No alerts match the current filters.", "لا توجد تنبيهات مطابقة للفلاتر.")}
                      </TableCell>
                    </TableRow>
                  )}
                  {filteredRows.map((row) => {
                    const meta = categoryMeta[row.category]
                    const Icon = meta.icon
                    const isSelected = selected?.alertId === row.alertId
                    const isCritical = row.priority === "Critical" && row.status !== "resolved"
                    const isUnread = row.status === "unread"

                    return (
                      <TableRow
                        key={row.alertId}
                        onClick={() => setSelectedId(row.alertId)}
                        className={cn(
                          "cursor-pointer",
                          isCritical && "bg-red-500/[0.04] hover:bg-red-500/[0.07]",
                          !isCritical && isUnread && "bg-blue-500/[0.04] hover:bg-blue-500/[0.07]",
                          isSelected && "ring-1 ring-inset ring-blue-500/40",
                        )}
                      >
                        <TableCell className="ps-4">
                          <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", priorityClass(row.priority))}>
                            <Flag className="size-3" />
                            {priorityLabel(row.priority)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md ring-1", categoryIconClass(meta.tone))}>
                              <Icon className="size-3.5" />
                            </span>
                            <span className="text-xs font-medium text-foreground">{categoryLabel(row.category)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-start gap-2">
                            <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-foreground">{row.sku}</p>
                              <p className="mt-0.5 text-[11px] text-muted-foreground">{row.affectedEntity}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <MapPin className="size-3" />
                            {row.location}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-md">
                          <p className="text-xs text-foreground">{row.message}</p>
                        </TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{row.createdAt}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                            {statusLabel(row.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-[11px] font-semibold text-foreground">{row.linkedRecord}</span>
                        </TableCell>
                        <TableCell
                          className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="flex min-w-max items-center gap-1.5">
                            <Button
                              size="xs"
                              className="gap-1"
                              disabled={row.status === "resolved"}
                              onClick={() => updateRowStatus(row.alertId, "active")}
                            >
                              <CheckCircle2 className="size-3" />
                              {t("Acknowledge", "اعتماد")}
                            </Button>
                            <Button
                              variant="outline"
                              size="xs"
                              className="gap-1"
                              disabled={row.status === "resolved"}
                              onClick={() => updateRowStatus(row.alertId, "snoozed")}
                            >
                              <BellOff className="size-3" />
                              {t("Snooze", "تأجيل")}
                            </Button>
                            <Button
                              variant="outline"
                              size="xs"
                              className="gap-1"
                              onClick={() => openAlertDetail(row)}
                            >
                              <ArrowUpRight className="size-3" />
                              {t("View detail", "عرض التفاصيل")}
                            </Button>
                            <Button variant="outline" size="icon-xs" aria-label={t("View linked record", "عرض السجل المرتبط")} asChild>
                              <a href={row.linkedHref}>
                                <ExternalLink className="size-3" />
                              </a>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Detail panel */}
        <div className="space-y-4">
          {selected ? (
            <Card className="xl:sticky xl:top-20">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-md ring-1",
                          categoryIconClass(categoryMeta[selected.category].tone),
                        )}
                      >
                        {React.createElement(categoryMeta[selected.category].icon, { className: "size-3.5" })}
                      </span>
                      <span className="truncate">{categoryLabel(selected.category)}</span>
                    </CardTitle>
                    <CardDescription className="mt-1 text-xs">
                      <span className="font-mono font-semibold">{selected.alertId}</span> · {selected.createdAt}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(selected.priority))}>
                    {priorityLabel(selected.priority)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <OutcomeRow
                  icon={AlertCircle}
                  label={t("Trigger reason", "سبب التنبيه")}
                  value={selected.triggerReason}
                />

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Metric icon={PackageSearch} label={t("Affected SKU / entity", "الصنف / الكيان المتأثر")} value={selected.affectedEntity} />
                  <Metric icon={MapPin} label={t("Location", "الموقع")} value={selected.location} />
                  <Metric icon={SlidersHorizontal} label={selected.currentValueLabel} value={selected.currentValue} tone="warning" />
                  <Metric icon={SlidersHorizontal} label={selected.thresholdLabel} value={selected.threshold} />
                </div>

                {selected.category === "WAC_SPIKE" && (
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <Metric icon={ReceiptText} label={t("Old WAC", "WAC القديم")} value={`SAR ${selected.oldWac?.toFixed(2) ?? "—"}`} />
                    <Metric icon={ReceiptText} label={t("New WAC", "WAC الجديد")} value={`SAR ${selected.newWac?.toFixed(2) ?? "—"}`} tone="warning" />
                    <Metric
                      icon={TrendingUp}
                      label={t("% increase", "نسبة الزيادة")}
                      value={`+${selected.wacPercentIncrease?.toFixed(1) ?? "—"}%`}
                      tone="danger"
                    />
                  </div>
                )}

                {(selected.category === "NEAR_EXPIRY" || selected.category === "EXPIRED") && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Metric icon={Calendar} label={t("Batch ID", "رقم الدفعة")} value={selected.batchId ?? "—"} />
                    <Metric
                      icon={Calendar}
                      label={t("Expiry date", "تاريخ الصلاحية")}
                      value={selected.expiryDate ?? "—"}
                      tone={selected.category === "EXPIRED" ? "danger" : "warning"}
                    />
                  </div>
                )}

                {(selected.category === "DELIVERY_PARTIAL_48H" || selected.category === "DELIVERY_EXCEPTION") && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <Metric
                      icon={Truck}
                      label={t("Remaining balance", "الرصيد المتبقي")}
                      value={selected.remainingBalance ?? "—"}
                      tone="warning"
                    />
                    <Metric
                      icon={Clock}
                      label={t("Age", "العمر")}
                      value={selected.ageHours != null ? `${selected.ageHours} h` : "—"}
                      tone={selected.ageHours && selected.ageHours > 48 ? "danger" : "warning"}
                    />
                  </div>
                )}

                {selected.category === "FINANCE_PUSH_FAILURE" && (
                  <div className="space-y-2.5">
                    <Metric icon={ReceiptText} label={t("Failed record", "السجل الفاشل")} value={selected.failedRecord ?? "—"} tone="danger" />
                    <OutcomeRow
                      icon={AlertCircle}
                      label={t("Error message", "رسالة الخطأ")}
                      value={selected.errorMessage ?? t("No error message captured.", "لا توجد رسالة خطأ.")}
                    />
                  </div>
                )}

                <OutcomeRow icon={Sparkles} label={t("Recommended action", "الإجراء الموصى به")} value={selected.recommendedAction} />

                <OutcomeRow
                  icon={ReceiptText}
                  label={t("Linked record", "السجل المرتبط")}
                  value={
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                      {selected.linkedRecord}
                      <a
                        href={selected.linkedHref}
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline dark:text-blue-400"
                      >
                        <ArrowUpRight className="size-3" />
                        {t("Open", "فتح")}
                      </a>
                    </span>
                  }
                />

                <Separator className="my-2" />

                <Button className="w-full gap-1.5" onClick={() => openAlertDetail(selected)}>
                  <ArrowUpRight className="size-3.5" />
                  {t("Open full detail", "فتح التفاصيل الكاملة")}
                </Button>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button
                    className="gap-1.5"
                    disabled={selected.status === "resolved"}
                    onClick={() => updateRowStatus(selected.alertId, "active")}
                  >
                    <CheckCircle2 className="size-3.5" />
                    {t("Acknowledge", "اعتماد")}
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-1.5"
                    disabled={selected.status === "resolved"}
                    onClick={() => updateRowStatus(selected.alertId, "snoozed")}
                  >
                    <BellOff className="size-3.5" />
                    {t("Snooze 24h", "تأجيل 24 س")}
                  </Button>
                  {selected.category === "LOW_STOCK" && (
                    <Button variant="outline" className="gap-1.5 sm:col-span-2">
                      <Mail className="size-3.5" />
                      {t("Forward to Purchasing", "تحويل إلى المشتريات")}
                    </Button>
                  )}
                  {(selected.category === "EXPIRED" || selected.category === "NEAR_EXPIRY") && (
                    <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
                      <a href="/dashboard/inventory/inventory-adjustment">
                        <SlidersHorizontal className="size-3.5" />
                        {t("Open adjustment", "فتح تسوية")}
                      </a>
                    </Button>
                  )}
                  {(selected.category === "DELIVERY_PARTIAL_48H" || selected.category === "DELIVERY_EXCEPTION") && (
                    <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
                      <a href={selected.linkedHref}>
                        <BookOpen className="size-3.5" />
                        {t("Open delivery ledger", "فتح دفتر التسليم")}
                      </a>
                    </Button>
                  )}
                  {selected.category === "FINANCE_PUSH_FAILURE" && (
                    <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
                      <a href={selected.linkedHref}>
                        <ReceiptText className="size-3.5" />
                        {t("Open purchase invoice", "فتح فاتورة الشراء")}
                      </a>
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="gap-1.5 sm:col-span-2"
                    disabled={selected.status === "resolved"}
                    onClick={() => updateRowStatus(selected.alertId, "resolved")}
                  >
                    <ShieldAlert className="size-3.5" />
                    {t("Escalate to GM", "تصعيد إلى المدير العام")}
                  </Button>
                  <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
                    <a href={selected.linkedHref}>
                      <ExternalLink className="size-3.5" />
                      {t("View linked document", "عرض المستند المرتبط")}
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="xl:sticky xl:top-20">
              <CardContent className="p-6 text-center text-xs text-muted-foreground">
                {t("Select an alert to see details.", "اختر تنبيها لعرض التفاصيل.")}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
