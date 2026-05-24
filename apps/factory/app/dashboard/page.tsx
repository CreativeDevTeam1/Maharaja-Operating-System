"use client"

import * as React from "react"
import {
  Package,
  PackageOpen,
  Truck,
  AlertTriangle,
  AlertCircle,
  AlertOctagon,
  TrendingUp,
  Clock,
  ChevronRight,
  ChevronLeft,
  FileText,
  FileWarning,
  PackageCheck,
  DollarSign,
  RefreshCw,
  Boxes,
  Calendar,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  Send,
} from "lucide-react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Badge,
  Button,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  Tabs,
  Alert,
  AlertTitle,
  AlertDescription,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"
import { ResponsiveTabsList } from "../../components/responsive-tabs-list"

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
type KpiTone = "default" | "warning" | "danger" | "success"
type WorkPriority = "high" | "medium" | "low"
type WorkStatus = "approved" | "partial" | "exception" | "pending"
type RiskKind = "low_stock" | "near_expiry" | "expired" | "price_spike" | "movement"
type ActivityKind = "receipt" | "movement" | "transfer" | "invoice" | "variance" | "adjustment"

// ─────────────────────────────────────────────────────────────────────────────
// KPI data — 2 rows: 4 operational + 3 alert
// ─────────────────────────────────────────────────────────────────────────────
const kpisOperational = [
  {
    label: "Current Stock Value",    labelAr: "قيمة المخزون الحالي",
    value: "SAR 1.84M",              delta: { value: "2.3%", up: true },
    sub: "2,418 SKUs in stock",      subAr: "2,418 units في المخزون",
    icon: Boxes, tone: "default" as KpiTone,
  },
  {
    label: "Pending Dispatches",     labelAr: "أوامر صرف معلقة",
    value: "23",                     delta: { value: "6", up: true },
    sub: "6 awaiting >24 h",        subAr: "6 معلقة لأكثر من 24 h",
    icon: Truck, tone: "warning" as KpiTone,
  },
  {
    label: "Pending Receipts",       labelAr: "استلامات معلقة",
    value: "11",
    sub: "3 partially received",     subAr: "3 تم استلامها جزئياً",
    icon: PackageOpen, tone: "default" as KpiTone,
  },
  {
    label: "Low Stock Items",        labelAr: "أصناف منخفضة",
    value: "18",                     delta: { value: "5", up: true },
    sub: "Below reorder point",      subAr: "تحت حد إعادة الطلب",
    icon: AlertTriangle, tone: "warning" as KpiTone,
  },
]

const kpisAlerts = [
  {
    label: "Expiry Alerts",          labelAr: "تنبيهات الصلاحية",
    value: "7",
    sub: "2 expired · 5 within 30 d", subAr: "2 منتهية · 5 خلال 30 days",
    icon: Calendar, tone: "danger" as KpiTone,
  },
  {
    label: "Price Spike Alerts",     labelAr: "تنبيهات ارتفاع الأسعار",
    value: "4",                      delta: { value: "12.8%", up: true },
    sub: "WAC variance >10%",        subAr: "انحراف WAC > 10%",
    icon: TrendingUp, tone: "warning" as KpiTone,
  },
  {
    label: "Delivery Exceptions",    labelAr: "استثناءات التوصيل",
    value: "5",
    sub: "2 older than 48 h",        subAr: "2 أقدم من 48 h",
    icon: FileWarning, tone: "danger" as KpiTone,
  },
]

const toneStyles: Record<KpiTone, { bg: string; text: string; ring: string; header: string }> = {
  default: { bg: "bg-muted",           text: "text-foreground",                         ring: "ring-border",          header: "bg-muted/40" },
  success: { bg: "bg-green-500/10",  text: "text-green-600 dark:text-green-400",  ring: "ring-green-500/20",  header: "bg-green-500/5" },
  warning: { bg: "bg-yellow-500/10",    text: "text-yellow-700 dark:text-yellow-400",      ring: "ring-yellow-500/25",    header: "bg-yellow-500/5" },
  danger:  { bg: "bg-red-500/10",      text: "text-red-600 dark:text-red-400",          ring: "ring-red-500/25",      header: "bg-red-500/5" },
}

// ─────────────────────────────────────────────────────────────────────────────
// Work queue
// ─────────────────────────────────────────────────────────────────────────────
const workQueue: {
  id: string; ref: string
  type: "kitchen" | "branch" | "partial" | "exception" | "adjustment"
  title: string; titleAr: string
  source: string; sourceAr: string
  lines: number; age: string; ageAr: string
  priority: WorkPriority; status: WorkStatus
}[] = [
  { id: "wq-1", ref: "KR-2034", type: "kitchen",    title: "Kitchen request — Pastry station",              titleAr: "طلب مطبخ — قسم المعجنات",           source: "Riyadh · Main Branch",       sourceAr: "الرياض · الفرع الرئيسي",     lines: 12, age: "18m",    ageAr: "18m",    priority: "high",   status: "approved" },
  { id: "wq-2", ref: "BR-1817", type: "branch",     title: "Branch dispatch — Jeddah Corniche",             titleAr: "صرف لفرع — كورنيش جدة",             source: "Direct distribution",        sourceAr: "توزيع مباشر",                lines: 24, age: "2h 14m", ageAr: "2h 14m", priority: "high",   status: "approved" },
  { id: "wq-3", ref: "DL-9921", type: "partial",    title: "Partial delivery — Al-Noor Trading",            titleAr: "توصيل جزئي — النور التجارية",        source: "PO #4471",                   sourceAr: "أمر شراء #4471",            lines: 18, age: "5h",     ageAr: "5h",     priority: "medium", status: "partial" },
  { id: "wq-4", ref: "EX-0442", type: "exception",  title: "Delivery exception — Gulf Supply Co.",          titleAr: "استثناء توصيل — شركة الخليج",        source: "Quantity variance · 3 lines",sourceAr: "انحراف كميات · 3 lines",    lines: 3,  age: "62h",    ageAr: "62h",    priority: "high",   status: "exception" },
  { id: "wq-5", ref: "ADJ-0118",type: "adjustment", title: "Adjustment approval — Cold storage cycle count",titleAr: "موافقة تسوية — جرد الثلاجة",         source: "Variance: -42 units",        sourceAr: "انحراف: -42 units",          lines: 8,  age: "1d 4h",  ageAr: "1d 4h",  priority: "medium", status: "pending" },
  { id: "wq-6", ref: "KR-2031", type: "kitchen",    title: "Kitchen request — Cold kitchen",                titleAr: "طلب مطبخ — المطبخ البارد",           source: "Riyadh · Olaya Branch",      sourceAr: "الرياض · فرع العليا",        lines: 7,  age: "44m",    ageAr: "44m",    priority: "low",    status: "approved" },
]

const priorityCfg: Record<WorkPriority, { label: string; labelAr: string; className: string; text: string }> = {
  high:   { label: "High",   labelAr: "عالية",  className: "border-red-500/15 bg-red-500/[0.05] text-red-700 dark:text-red-500",         text: "text-red-700 dark:text-red-500" },
  medium: { label: "Medium", labelAr: "متوسطة", className: "border-yellow-500/15 bg-yellow-500/[0.05] text-yellow-700 dark:text-yellow-500", text: "text-yellow-700 dark:text-yellow-500" },
  low:    { label: "Low",    labelAr: "منخفضة", className: "border-foreground/10 text-muted-foreground",                                  text: "text-muted-foreground" },
}

const statusCfg: Record<WorkStatus, { label: string; labelAr: string; className: string; dot: string }> = {
  approved:  { label: "Approved",         labelAr: "معتمد",           className: "border-green-500/15 bg-green-500/[0.05] text-green-700 dark:text-green-500", dot: "bg-green-500/60" },
  partial:   { label: "Partial",          labelAr: "جزئي",            className: "border-yellow-500/15 bg-yellow-500/[0.05] text-yellow-700 dark:text-yellow-500",         dot: "bg-yellow-500/60" },
  exception: { label: "Exception",        labelAr: "استثناء",         className: "border-red-500/15 bg-red-500/[0.05] text-red-700 dark:text-red-500",                 dot: "bg-red-500/60" },
  pending:   { label: "Pending Approval", labelAr: "بانتظار الموافقة",className: "border-blue-500/15 bg-blue-500/[0.05] text-blue-700 dark:text-blue-500",                 dot: "bg-blue-500/60" },
}

// ─────────────────────────────────────────────────────────────────────────────
// Risk panel
// ─────────────────────────────────────────────────────────────────────────────
const risks: { id: string; kind: RiskKind; title: string; titleAr: string; detail: string; detailAr: string; meta: string; metaAr: string }[] = [
  { id: "r1", kind: "expired",     title: "Cream Cheese 2kg · Batch #B-3318",  titleAr: "كريم تشيز 2kg · دفعة #B-3318",  detail: "Expired 3 days ago",     detailAr: "منتهية منذ 3 days",  meta: "Cold storage · 12 units",   metaAr: "تبريد · 12 units" },
  { id: "r2", kind: "near_expiry", title: "Mozzarella 5kg · Batch #B-3402",    titleAr: "موزاريلا 5kg · دفعة #B-3402",    detail: "Expires in 6 days",      detailAr: "تنتهي خلال 6 days",  meta: "Cold storage · 24 units",   metaAr: "تبريد · 24 units" },
  { id: "r3", kind: "low_stock",   title: "Flour Type 55 · 25kg sacks",        titleAr: "دقيق نوع 55 · أكياس 25kg",        detail: "8 units · reorder at 20",detailAr: "8 units · إعادة طلب عند 20", meta: "Dry storage",         metaAr: "تخزين جاف" },
  { id: "r4", kind: "low_stock",   title: "Olive Oil Extra Virgin · 5L",       titleAr: "زيت زيتون بكر ممتاز · 5L",     detail: "3 units · reorder at 10",detailAr: "3 units · إعادة طلب عند 10", meta: "Dry storage",         metaAr: "تخزين جاف" },
  { id: "r5", kind: "price_spike", title: "Saffron · 10g",                     titleAr: "زعفران · 10g",                  detail: "WAC up 18.4% this week", detailAr: "WAC ارتفع 18.4%",    meta: "Last PO #4468",            metaAr: "آخر أمر شراء #4468" },
  { id: "r6", kind: "price_spike", title: "Pistachios · 1kg",                  titleAr: "فستق · 1kg",                    detail: "WAC up 11.2% this week", detailAr: "WAC ارتفع 11.2%",    meta: "Last PO #4470",            metaAr: "آخر أمر شراء #4470" },
  { id: "r7", kind: "movement",    title: "Negative on-hand · Tomato Paste",   titleAr: "رصيد سالب · معجون طماطم",         detail: "On-hand: -4 units",       detailAr: "الرصيد: -4 units",   meta: "Pending adjustment",        metaAr: "بانتظار تسوية" },
]

const riskCfg: Record<RiskKind, { label: string; labelAr: string; icon: React.ElementType; color: string; bg: string }> = {
  expired:     { label: "Expired",        labelAr: "منتهية",        icon: AlertOctagon,  color: "text-red-600 dark:text-red-500",     bg: "bg-red-500/[0.08]" },
  near_expiry: { label: "Near Expiry",    labelAr: "قارب الانتهاء", icon: Calendar,      color: "text-yellow-600 dark:text-yellow-500", bg: "bg-yellow-500/[0.08]" },
  low_stock:   { label: "Low Stock",      labelAr: "مخزون منخفض",   icon: AlertTriangle, color: "text-yellow-600 dark:text-yellow-500", bg: "bg-yellow-500/[0.08]" },
  price_spike: { label: "Price Spike",    labelAr: "ارتفاع سعر",    icon: TrendingUp,    color: "text-yellow-600 dark:text-yellow-500",bg: "bg-yellow-500/[0.08]" },
  movement:    { label: "Stock Movement", labelAr: "حركة مخزون",    icon: RefreshCw,     color: "text-blue-600 dark:text-blue-500",bg: "bg-blue-500/[0.08]" },
}

// ─────────────────────────────────────────────────────────────────────────────
// Activity
// ─────────────────────────────────────────────────────────────────────────────
const activity: { id: number; kind: ActivityKind; title: string; titleAr: string; ref: string; time: string; timeAr: string; status: "ok" | "warn" | "info" }[] = [
  { id: 1, kind: "receipt",    title: "Supplier delivery recorded — Al-Noor Trading",  titleAr: "تم تسجيل توصيل المورد — النور التجارية",  ref: "GRN-7821", time: "3 min ago",  timeAr: "قبل 3 min",  status: "ok" },
  { id: 2, kind: "movement",   title: "Stock movement — Cold storage transfer",        titleAr: "حركة مخزون — تحويل التبريد",              ref: "MV-4421",  time: "12 min ago", timeAr: "قبل 12 min", status: "info" },
  { id: 3, kind: "transfer",   title: "Transfer voucher generated — Jeddah Corniche",  titleAr: "تم إصدار سند تحويل — كورنيش جدة",        ref: "TV-1817",  time: "28 min ago", timeAr: "قبل 28 min", status: "ok" },
  { id: 4, kind: "invoice",    title: "Purchase invoice pushed to Finance",            titleAr: "تم إرسال فاتورة الشراء إلى المالية",      ref: "INV-9914", time: "1 hr ago",   timeAr: "قبل 1 h",     status: "ok" },
  { id: 5, kind: "variance",   title: "Delivery variance created — Gulf Supply Co.",   titleAr: "تم إنشاء انحراف توصيل — شركة الخليج",    ref: "VAR-0442", time: "2 hr ago",   timeAr: "قبل 2 h",   status: "warn" },
  { id: 6, kind: "adjustment", title: "Adjustment rejected — Cycle count: Pastry",    titleAr: "تم رفض التسوية — جرد قسم المعجنات",       ref: "ADJ-0117", time: "4 hr ago",   timeAr: "قبل 4 h",  status: "warn" },
]

const activityIcon: Record<ActivityKind, React.ElementType> = {
  receipt: PackageCheck, movement: RefreshCw, transfer: Truck,
  invoice: FileText, variance: FileWarning, adjustment: Send,
}

// ─────────────────────────────────────────────────────────────────────────────
// Documents / finance
// ─────────────────────────────────────────────────────────────────────────────
const documents: { ref: string; type: "invoice" | "transfer"; party: string; partyAr: string; amount: string; status: "pushed" | "failed" | "pending" }[] = [
  { ref: "INV-9914", type: "invoice",  party: "Al-Noor Trading",   partyAr: "النور التجارية",       amount: "SAR 42,180", status: "pushed" },
  { ref: "INV-9913", type: "invoice",  party: "Gulf Supply Co.",    partyAr: "شركة الخليج للإمداد", amount: "SAR 18,640", status: "failed" },
  { ref: "TV-1817",  type: "transfer", party: "Jeddah Corniche",   partyAr: "كورنيش جدة",           amount: "—",           status: "pushed" },
  { ref: "INV-9912", type: "invoice",  party: "Spice Route Co.",    partyAr: "طريق التوابل",         amount: "SAR 6,420",  status: "pending" },
]

const docStatusCfg: Record<"pushed" | "failed" | "pending", { label: string; labelAr: string; className: string }> = {
  pushed:  { label: "Pushed",  labelAr: "تم الإرسال", className: "border-green-500/15 bg-green-500/[0.05] text-green-700 dark:text-green-500" },
  failed:  { label: "Failed",  labelAr: "فشل",        className: "border-red-500/15 bg-red-500/[0.05] text-red-700 dark:text-red-500" },
  pending: { label: "Pending", labelAr: "معلق",       className: "border-yellow-500/15 bg-yellow-500/[0.05] text-yellow-700 dark:text-yellow-500" },
}

// ─────────────────────────────────────────────────────────────────────────────
// KPI card sub-component
// ─────────────────────────────────────────────────────────────────────────────
function KpiCard({ k, isRtl }: { k: typeof kpisOperational[number]; isRtl: boolean }) {
  const s = toneStyles[k.tone]
  return (
    <Card className="relative h-full items-stretch justify-start overflow-hidden py-0">
      <CardContent className="flex h-full min-h-[128px] flex-col items-stretch justify-start p-3 sm:p-3.5 lg:p-4">
        <div className="flex flex-col items-stretch justify-start gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className={cn("flex items-center justify-center size-9 rounded-lg shrink-0", s.bg)}>
              <k.icon className={cn("size-4", s.text)} />
            </div>
            {"delta" in k && k.delta && (
              <span className={cn(
                "inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums font-mono px-1.5 py-0.5 rounded-md",
                k.delta.up ? "bg-red-500/10 text-red-700 dark:text-red-400" : "bg-green-500/10 text-green-700 dark:text-green-400"
              )}>
                {k.delta.up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                {k.delta.value}
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-[12px] font-medium leading-snug text-muted-foreground rtl:text-right">
            {isRtl ? k.labelAr : k.label}
          </p>
          <p className="text-xl sm:text-2xl font-bold tracking-tight leading-none text-foreground font-mono tabular-nums rtl:text-right">
            {k.value}
          </p>
        </div>
        <p className="mt-auto pt-2 text-[10px] sm:text-[11px] leading-snug text-muted-foreground truncate rtl:text-right">
          {isRtl ? k.subAr : k.sub}
        </p>
      </CardContent>
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const Chevron = isRtl ? ChevronLeft : ChevronRight

  const now = new Date().toLocaleDateString(isRtl ? "ar-EG-u-ca-gregory-nu-latn" : "en-GB", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  })

  const [queueTab, setQueueTab] = React.useState<"all" | "kitchen" | "branch" | "partial" | "exception" | "adjustment">("all")
  const filteredQueue = queueTab === "all" ? workQueue : workQueue.filter((w) => w.type === queueTab)

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-10 sm:space-y-14 lg:space-y-20" dir={isRtl ? "rtl" : "ltr"}>

      {/* Page header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground rtl:text-right">
          {isRtl ? "عمليات المخزون" : "Inventory Operations"}
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5 rtl:text-right">{now}</p>
      </div>

      {/* Critical alert banner */}
      <section className="space-y-4 sm:space-y-5 lg:space-y-6">
      <Alert className="border-red-500/40 bg-red-500/[0.06] text-red-700 dark:text-red-400 [&>svg]:text-red-600 dark:[&>svg]:text-red-400">
        <AlertOctagon className="size-4" />
        <AlertTitle className="text-sm font-semibold">
          {isRtl ? "تتطلب اهتماماً فورياً" : "Requires immediate attention"}
        </AlertTitle>
        <AlertDescription className="text-xs text-red-600/90 dark:text-red-400/80 mt-0.5">
          {isRtl
            ? "2 دفعة منتهية الصلاحية في التبريد · 2 استثناءات توصيل أقدم من 48 h · فاتورة شراء واحدة فشلت في الإرسال إلى المالية"
            : "2 expired batches in cold storage · 2 delivery exceptions older than 48 h · 1 purchase invoice failed to push to Finance"}
        </AlertDescription>
      </Alert>

      {/* ── Row 1: Operational KPIs (4 cards) ── */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-2 rtl:text-right">
          {isRtl ? "الملخص التشغيلي" : "Operational Summary"}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {kpisOperational.map((k) => <KpiCard key={k.label} k={k} isRtl={isRtl} />)}
        </div>
      </div>

      {/* ── Row 2: Alert KPIs (3 cards) ── */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-2 rtl:text-right">
          {isRtl ? "تنبيهات المخزون" : "Inventory Alerts"}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
          {kpisAlerts.map((k) => <KpiCard key={k.label} k={k} isRtl={isRtl} />)}
        </div>
      </div>

      </section>

      {/* ── Row 3: Primary Work Queue — full width ── */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <CardTitle className="text-sm sm:text-base">
                {isRtl ? "قائمة العمل الأساسية" : "Primary Work Queue"}
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {isRtl
                  ? `${filteredQueue.length} عناصر تتطلب إجراءً`
                  : `${filteredQueue.length} items requiring action`}
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" className="gap-2 h-8">
              {isRtl ? "عرض الكل" : "View all"}
              <Chevron className="size-3.5" />
            </Button>
          </div>

          <Tabs
            value={queueTab}
            onValueChange={(v) => setQueueTab(v as typeof queueTab)}
            className="mt-3 sm:mt-4"
            dir={isRtl ? "rtl" : "ltr"}
          >
            <ResponsiveTabsList
              value={queueTab}
              onValueChange={(v) => setQueueTab(v as typeof queueTab)}
              tabs={[
                { value: "all",        label: isRtl ? "الكل"      : "All",         count: workQueue.length },
                { value: "kitchen",    label: isRtl ? "مطبخ"      : "Kitchen",     count: workQueue.filter(w => w.type === "kitchen").length },
                { value: "branch",     label: isRtl ? "فروع"      : "Branch",      count: workQueue.filter(w => w.type === "branch").length },
                { value: "partial",    label: isRtl ? "جزئي"      : "Partial",     count: workQueue.filter(w => w.type === "partial").length },
                { value: "exception",  label: isRtl ? "استثناءات" : "Exceptions",  count: workQueue.filter(w => w.type === "exception").length },
                { value: "adjustment", label: isRtl ? "تسويات"    : "Adjustments", count: workQueue.filter(w => w.type === "adjustment").length },
              ]}
            />
          </Tabs>
        </CardHeader>

        <CardContent className="p-0">
          {filteredQueue.length === 0 ? (
            <Empty className="py-12">
              <EmptyHeader>
                <EmptyMedia variant="icon"><CheckCircle2 className="size-5" /></EmptyMedia>
                <EmptyTitle>{isRtl ? "لا توجد عناصر" : "No items in queue"}</EmptyTitle>
                <EmptyDescription>
                  {isRtl ? "كل العناصر في هذه الفئة تمت معالجتها." : "All items in this category have been processed."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="overflow-x-auto">
            <Table dir={isRtl ? "rtl" : "ltr"}>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-t">
                  <TableHead className="h-10 text-[11px] uppercase tracking-wide text-muted-foreground ps-6 w-28">{isRtl ? "المرجع" : "Reference"}</TableHead>
                  <TableHead className="h-10 text-[11px] uppercase tracking-wide text-muted-foreground">{isRtl ? "الوصف" : "Description"}</TableHead>
                  <TableHead className="h-10 text-[11px] uppercase tracking-wide text-muted-foreground text-center w-20">{isRtl ? "أصناف" : "Lines"}</TableHead>
                  <TableHead className="h-10 text-[11px] uppercase tracking-wide text-muted-foreground w-24">{isRtl ? "العمر" : "Age"}</TableHead>
                  <TableHead className="h-10 text-[11px] uppercase tracking-wide text-muted-foreground w-24">{isRtl ? "الأولوية" : "Priority"}</TableHead>
                  <TableHead className="h-10 text-[11px] uppercase tracking-wide text-muted-foreground w-36">{isRtl ? "الحالة" : "Status"}</TableHead>
                  <TableHead className="h-10 w-10 pe-4" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredQueue.map((w) => {
                  const p = priorityCfg[w.priority]
                  const s = statusCfg[w.status]
                  const ageWarn = w.age.includes("d") || (w.age.includes("h") && parseInt(w.age) >= 24)
                  return (
                    <TableRow key={w.id} className="group cursor-pointer">
                      <TableCell className="font-mono text-xs ps-6 tabular-nums text-foreground font-medium rtl:text-right">
                        {w.ref}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium text-foreground leading-tight rtl:text-right">
                          {isRtl ? w.titleAr : w.title}
                        </div>
                        <div className="text-[12px] text-muted-foreground mt-0.5 rtl:text-right">
                          {isRtl ? w.sourceAr : w.source}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-center font-mono tabular-nums text-foreground">
                        {w.lines}
                      </TableCell>
                      <TableCell>
                        <span className={cn(
                          "inline-flex items-center gap-1.5 text-xs font-mono tabular-nums",
                          ageWarn ? "text-red-600 dark:text-red-400 font-semibold" : "text-muted-foreground"
                        )}>
                          <Clock className="size-3 shrink-0" />
                          {isRtl ? w.ageAr : w.age}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-xs font-medium", p.text)}>
                          {isRtl ? p.labelAr : p.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("text-[11px] px-2 h-5 gap-1.5", s.className)}>
                          <span className={cn("size-1.5 rounded-full shrink-0", s.dot)} />
                          {isRtl ? s.labelAr : s.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="pe-4">
                        <Chevron className="size-4 text-muted-foreground/40 group-hover:text-foreground transition-colors" />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Row 4: Risk | Documents (2-col) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">

        {/* Inventory risk */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-sm">{isRtl ? "مخاطر المخزون" : "Inventory Risk"}</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {isRtl ? `${risks.length} عناصر تتطلب مراجعة` : `${risks.length} items require review`}
                </CardDescription>
              </div>
              <div className="flex items-center justify-center size-9 rounded-lg bg-yellow-500/10 shrink-0">
                <AlertCircle className="size-4 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="!px-0 flex flex-col flex-1">
            <div className="flex-1 divide-y divide-border">
              {risks.map((r) => {
                const c = riskCfg[r.kind]
                return (
                  <div key={r.id} className="px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3 lg:py-4 hover:bg-muted/40 transition-colors cursor-pointer">
                    <p className="text-xs font-medium text-foreground truncate rtl:text-right">
                      {isRtl ? r.titleAr : r.title}
                    </p>
                    <p className={cn("text-[11px] mt-0.5 font-medium rtl:text-right", c.color)}>
                      {isRtl ? r.detailAr : r.detail}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-3 truncate rtl:text-right">
                      {isRtl ? r.metaAr : r.meta}
                    </p>
                  </div>
                )
              })}
            </div>
            <div className="px-3 sm:px-4 lg:px-6 mt-auto pt-6 sm:pt-8 pb-3 sm:pb-4">
              <Button variant="outline" size="sm" className="w-full h-9 text-xs gap-1.5">
                {isRtl ? "عرض الكل" : "View all"}
                <Chevron className="size-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Documents & Finance */}
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-sm">{isRtl ? "المستندات والمالية" : "Documents & Finance"}</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {isRtl ? "آخر دفعات إلى نظام المالية" : "Latest pushes to Finance system"}
                </CardDescription>
              </div>
              <div className="flex items-center justify-center size-9 rounded-lg bg-muted shrink-0">
                <DollarSign className="size-4 text-muted-foreground" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="!px-0 flex flex-col flex-1">
            <div className="flex-1 divide-y divide-border">
              {documents.map((d) => {
                const s = docStatusCfg[d.status]
                const Icon = d.type === "invoice" ? FileText : Truck
                return (
                  <div key={d.ref} className="px-3 sm:px-4 lg:px-6 py-3 sm:py-3.5 hover:bg-muted/40 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium tabular-nums text-foreground">{d.ref}</span>
                      <Badge variant="outline" className={cn("h-4 text-[10px] px-1.5 shrink-0", s.className)}>
                        {isRtl ? s.labelAr : s.label}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5 rtl:text-right">
                      {isRtl ? d.partyAr : d.party}
                    </p>
                    <p className="text-sm font-semibold font-mono tabular-nums text-foreground mt-4 rtl:text-right">
                      {d.amount}
                    </p>
                  </div>
                )
              })}
            </div>
            <Separator />
            <div className="px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between bg-red-500/[0.04]">
              <span className="text-[12px] text-red-700 dark:text-red-400 flex items-center gap-1.5 font-medium">
                <XCircle className="size-3.5" />
                {isRtl ? "1 فاتورة فشل إرسالها" : "1 invoice failed to push"}
              </span>
              <Button variant="link" size="sm" className="h-auto p-0 text-[12px] text-red-600 dark:text-red-400 font-semibold">
                {isRtl ? "مراجعة" : "Review"}
              </Button>
            </div>
            <div className="px-3 sm:px-4 lg:px-6 mt-auto pt-6 sm:pt-8 pb-3 sm:pb-4">
              <Button variant="outline" size="sm" className="w-full h-9 text-xs gap-1.5">
                {isRtl ? "عرض جميع المستندات" : "View all documents"}
                <Chevron className="size-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Row 5: Recent Activity — full width ── */}
      {/* NOTE: Audit-log tables follow this pattern throughout the app:
          Card > CardHeader toolbar + CardContent p-0 overflow-x-auto > Table.
          This gives horizontal scroll on narrow screens without breaking layout. */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm sm:text-base flex items-center gap-2">
            <RefreshCw className="size-4 text-muted-foreground" />
            {isRtl ? "النشاط الأخير" : "Recent Activity"}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table dir={isRtl ? "rtl" : "ltr"}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-9 text-[11px] uppercase tracking-wide ps-2 sm:ps-2.5 lg:ps-3 w-36">
                  {isRtl ? "النوع" : "Type"}
                </TableHead>
                <TableHead className="h-9 text-[11px] uppercase tracking-wide">
                  {isRtl ? "الوصف" : "Description"}
                </TableHead>
                <TableHead className="h-9 text-[11px] uppercase tracking-wide w-28">
                  {isRtl ? "المرجع" : "Reference"}
                </TableHead>
                <TableHead className="h-9 text-[11px] uppercase tracking-wide w-28">
                  {isRtl ? "الوقت" : "Time"}
                </TableHead>
                <TableHead className="h-9 text-[11px] uppercase tracking-wide w-28 pe-2 sm:pe-2.5 lg:pe-3">
                  {isRtl ? "الحالة" : "Status"}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activity.map((a) => {
                const Icon = activityIcon[a.kind]
                const kindLabels: Record<ActivityKind, { en: string; ar: string }> = {
                  receipt:    { en: "Receipt",    ar: "استلام" },
                  movement:   { en: "Movement",   ar: "حركة" },
                  transfer:   { en: "Transfer",   ar: "تحويل" },
                  invoice:    { en: "Invoice",    ar: "فاتورة" },
                  variance:   { en: "Variance",   ar: "انحراف" },
                  adjustment: { en: "Adjustment", ar: "تسوية" },
                }
                const dot =
                  a.status === "ok"   ? "bg-green-500" :
                  a.status === "warn" ? "bg-yellow-500"   : "bg-blue-500"
                return (
                  <TableRow key={a.id} className="cursor-pointer">
                    <TableCell className="ps-2 sm:ps-2.5 lg:ps-3 py-2.5 sm:py-3 lg:py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center size-6 rounded-md bg-muted shrink-0">
                          <Icon className="size-3 text-muted-foreground" />
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {isRtl ? kindLabels[a.kind].ar : kindLabels[a.kind].en}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-2.5 sm:py-3 lg:py-4 min-w-[220px]">
                      <span className="text-sm font-medium text-foreground leading-snug">
                        {isRtl ? a.titleAr : a.title}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 sm:py-3 lg:py-4">
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {a.ref}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 sm:py-3 lg:py-4 whitespace-nowrap">
                      <span className="text-xs text-muted-foreground">
                        {isRtl ? a.timeAr : a.time}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 sm:py-3 lg:py-4 pe-2 sm:pe-2.5 lg:pe-3">
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 text-[10px] px-2 gap-1.5 whitespace-nowrap",
                          a.status === "ok"   && "border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-400",
                          a.status === "warn" && "border-yellow-500/40 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
                          a.status === "info" && "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-400",
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full shrink-0", dot)} />
                        {a.status === "ok"   ? (isRtl ? "مكتمل"  : "Success") :
                         a.status === "warn" ? (isRtl ? "تحذير"  : "Warning") :
                                              (isRtl ? "معلومة" : "Info")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <div className="px-3 sm:px-4 mt-4 sm:mt-6 pb-3 sm:pb-4">
            <Button variant="outline" size="sm" className="w-full h-9 text-xs gap-1.5">
              {isRtl ? "عرض سجل النشاط الكامل" : "View full activity log"}
              <Chevron className="size-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>

    </div>
  )
}
