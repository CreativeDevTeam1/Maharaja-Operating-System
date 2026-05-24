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
  TabsList,
  TabsTrigger,
  Alert,
  AlertTitle,
  AlertDescription,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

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
    sub: "2,418 SKUs in stock",      subAr: "٢٬٤١٨ وحدة في المخزون",
    icon: Boxes, tone: "default" as KpiTone,
  },
  {
    label: "Pending Dispatches",     labelAr: "أوامر صرف معلقة",
    value: "23",                     delta: { value: "6", up: true },
    sub: "6 awaiting >24 h",        subAr: "٦ معلقة لأكثر من ٢٤ ساعة",
    icon: Truck, tone: "warning" as KpiTone,
  },
  {
    label: "Pending Receipts",       labelAr: "استلامات معلقة",
    value: "11",
    sub: "3 partially received",     subAr: "٣ تم استلامها جزئياً",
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
    sub: "2 expired · 5 within 30 d", subAr: "٢ منتهية · ٥ خلال ٣٠ يوم",
    icon: Calendar, tone: "danger" as KpiTone,
  },
  {
    label: "Price Spike Alerts",     labelAr: "تنبيهات ارتفاع الأسعار",
    value: "4",                      delta: { value: "12.8%", up: true },
    sub: "WAC variance >10%",        subAr: "انحراف WAC > ١٠٪",
    icon: TrendingUp, tone: "warning" as KpiTone,
  },
  {
    label: "Delivery Exceptions",    labelAr: "استثناءات التوصيل",
    value: "5",
    sub: "2 older than 48 h",        subAr: "٢ أقدم من ٤٨ ساعة",
    icon: FileWarning, tone: "danger" as KpiTone,
  },
]

const toneStyles: Record<KpiTone, { bg: string; text: string; ring: string; header: string }> = {
  default: { bg: "bg-muted",           text: "text-foreground",                         ring: "ring-border",          header: "bg-muted/40" },
  success: { bg: "bg-emerald-500/10",  text: "text-emerald-600 dark:text-emerald-400",  ring: "ring-emerald-500/20",  header: "bg-emerald-500/5" },
  warning: { bg: "bg-amber-500/10",    text: "text-amber-700 dark:text-amber-400",      ring: "ring-amber-500/25",    header: "bg-amber-500/5" },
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
  { id: "wq-1", ref: "KR-2034", type: "kitchen",    title: "Kitchen request — Pastry station",              titleAr: "طلب مطبخ — قسم المعجنات",           source: "Riyadh · Main Branch",       sourceAr: "الرياض · الفرع الرئيسي",     lines: 12, age: "18m",    ageAr: "١٨د",    priority: "high",   status: "approved" },
  { id: "wq-2", ref: "BR-1817", type: "branch",     title: "Branch dispatch — Jeddah Corniche",             titleAr: "صرف لفرع — كورنيش جدة",             source: "Direct distribution",        sourceAr: "توزيع مباشر",                lines: 24, age: "2h 14m", ageAr: "٢س ١٤د", priority: "high",   status: "approved" },
  { id: "wq-3", ref: "DL-9921", type: "partial",    title: "Partial delivery — Al-Noor Trading",            titleAr: "توصيل جزئي — النور التجارية",        source: "PO #4471",                   sourceAr: "أمر شراء #٤٤٧١",            lines: 18, age: "5h",     ageAr: "٥س",     priority: "medium", status: "partial" },
  { id: "wq-4", ref: "EX-0442", type: "exception",  title: "Delivery exception — Gulf Supply Co.",          titleAr: "استثناء توصيل — شركة الخليج",        source: "Quantity variance · 3 lines",sourceAr: "انحراف كميات · ٣ أصناف",    lines: 3,  age: "62h",    ageAr: "٦٢س",    priority: "high",   status: "exception" },
  { id: "wq-5", ref: "ADJ-0118",type: "adjustment", title: "Adjustment approval — Cold storage cycle count",titleAr: "موافقة تسوية — جرد الثلاجة",         source: "Variance: -42 units",        sourceAr: "انحراف: -٤٢ وحدة",          lines: 8,  age: "1d 4h",  ageAr: "١ي ٤س",  priority: "medium", status: "pending" },
  { id: "wq-6", ref: "KR-2031", type: "kitchen",    title: "Kitchen request — Cold kitchen",                titleAr: "طلب مطبخ — المطبخ البارد",           source: "Riyadh · Olaya Branch",      sourceAr: "الرياض · فرع العليا",        lines: 7,  age: "44m",    ageAr: "٤٤د",    priority: "low",    status: "approved" },
]

const priorityCfg: Record<WorkPriority, { label: string; labelAr: string; variant: "destructive" | "default" | "outline" }> = {
  high:   { label: "High",   labelAr: "عالية",  variant: "destructive" },
  medium: { label: "Medium", labelAr: "متوسطة", variant: "default" },
  low:    { label: "Low",    labelAr: "منخفضة", variant: "outline" },
}

const statusCfg: Record<WorkStatus, { label: string; labelAr: string; className: string; dot: string }> = {
  approved:  { label: "Approved",         labelAr: "معتمد",           className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  partial:   { label: "Partial",          labelAr: "جزئي",            className: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",         dot: "bg-amber-500" },
  exception: { label: "Exception",        labelAr: "استثناء",         className: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400",                 dot: "bg-red-500" },
  pending:   { label: "Pending Approval", labelAr: "بانتظار الموافقة",className: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",                 dot: "bg-sky-500" },
}

// ─────────────────────────────────────────────────────────────────────────────
// Risk panel
// ─────────────────────────────────────────────────────────────────────────────
const risks: { id: string; kind: RiskKind; title: string; titleAr: string; detail: string; detailAr: string; meta: string; metaAr: string }[] = [
  { id: "r1", kind: "expired",     title: "Cream Cheese 2kg · Batch #B-3318",  titleAr: "كريم تشيز ٢كجم · دفعة #B-3318",  detail: "Expired 3 days ago",     detailAr: "منتهية منذ ٣ أيام",  meta: "Cold storage · 12 units",   metaAr: "تبريد · ١٢ وحدة" },
  { id: "r2", kind: "near_expiry", title: "Mozzarella 5kg · Batch #B-3402",    titleAr: "موزاريلا ٥كجم · دفعة #B-3402",    detail: "Expires in 6 days",      detailAr: "تنتهي خلال ٦ أيام",  meta: "Cold storage · 24 units",   metaAr: "تبريد · ٢٤ وحدة" },
  { id: "r3", kind: "low_stock",   title: "Flour Type 55 · 25kg sacks",        titleAr: "دقيق نوع ٥٥ · أكياس ٢٥كجم",        detail: "8 units · reorder at 20",detailAr: "٨ وحدات · إعادة طلب عند ٢٠", meta: "Dry storage",         metaAr: "تخزين جاف" },
  { id: "r4", kind: "low_stock",   title: "Olive Oil Extra Virgin · 5L",       titleAr: "زيت زيتون بكر ممتاز · ٥ لتر",     detail: "3 units · reorder at 10",detailAr: "٣ وحدات · إعادة طلب عند ١٠", meta: "Dry storage",         metaAr: "تخزين جاف" },
  { id: "r5", kind: "price_spike", title: "Saffron · 10g",                     titleAr: "زعفران · ١٠ جم",                  detail: "WAC up 18.4% this week", detailAr: "WAC ارتفع ١٨٫٤٪",    meta: "Last PO #4468",            metaAr: "آخر أمر شراء #٤٤٦٨" },
  { id: "r6", kind: "price_spike", title: "Pistachios · 1kg",                  titleAr: "فستق · ١ كجم",                    detail: "WAC up 11.2% this week", detailAr: "WAC ارتفع ١١٫٢٪",    meta: "Last PO #4470",            metaAr: "آخر أمر شراء #٤٤٧٠" },
  { id: "r7", kind: "movement",    title: "Negative on-hand · Tomato Paste",   titleAr: "رصيد سالب · معجون طماطم",         detail: "On-hand: -4 units",       detailAr: "الرصيد: -٤ وحدات",   meta: "Pending adjustment",        metaAr: "بانتظار تسوية" },
]

const riskCfg: Record<RiskKind, { label: string; labelAr: string; icon: React.ElementType; color: string; bg: string }> = {
  expired:     { label: "Expired",        labelAr: "منتهية",        icon: AlertOctagon,  color: "text-red-600 dark:text-red-400",    bg: "bg-red-500/10" },
  near_expiry: { label: "Near Expiry",    labelAr: "قارب الانتهاء", icon: Calendar,      color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-500/10" },
  low_stock:   { label: "Low Stock",      labelAr: "مخزون منخفض",   icon: AlertTriangle, color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-500/10" },
  price_spike: { label: "Price Spike",    labelAr: "ارتفاع سعر",    icon: TrendingUp,    color: "text-orange-600 dark:text-orange-400",bg: "bg-orange-500/10" },
  movement:    { label: "Stock Movement", labelAr: "حركة مخزون",    icon: RefreshCw,     color: "text-violet-600 dark:text-violet-400",bg: "bg-violet-500/10" },
}

// ─────────────────────────────────────────────────────────────────────────────
// Activity
// ─────────────────────────────────────────────────────────────────────────────
const activity: { id: number; kind: ActivityKind; title: string; titleAr: string; ref: string; time: string; timeAr: string; status: "ok" | "warn" | "info" }[] = [
  { id: 1, kind: "receipt",    title: "Supplier delivery recorded — Al-Noor Trading",  titleAr: "تم تسجيل توصيل المورد — النور التجارية",  ref: "GRN-7821", time: "3 min ago",  timeAr: "قبل ٣ دقائق",  status: "ok" },
  { id: 2, kind: "movement",   title: "Stock movement — Cold storage transfer",        titleAr: "حركة مخزون — تحويل التبريد",              ref: "MV-4421",  time: "12 min ago", timeAr: "قبل ١٢ دقيقة", status: "info" },
  { id: 3, kind: "transfer",   title: "Transfer voucher generated — Jeddah Corniche",  titleAr: "تم إصدار سند تحويل — كورنيش جدة",        ref: "TV-1817",  time: "28 min ago", timeAr: "قبل ٢٨ دقيقة", status: "ok" },
  { id: 4, kind: "invoice",    title: "Purchase invoice pushed to Finance",            titleAr: "تم إرسال فاتورة الشراء إلى المالية",      ref: "INV-9914", time: "1 hr ago",   timeAr: "قبل ساعة",     status: "ok" },
  { id: 5, kind: "variance",   title: "Delivery variance created — Gulf Supply Co.",   titleAr: "تم إنشاء انحراف توصيل — شركة الخليج",    ref: "VAR-0442", time: "2 hr ago",   timeAr: "قبل ساعتين",   status: "warn" },
  { id: 6, kind: "adjustment", title: "Adjustment rejected — Cycle count: Pastry",    titleAr: "تم رفض التسوية — جرد قسم المعجنات",       ref: "ADJ-0117", time: "4 hr ago",   timeAr: "قبل ٤ ساعات",  status: "warn" },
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
  pushed:  { label: "Pushed",  labelAr: "تم الإرسال", className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  failed:  { label: "Failed",  labelAr: "فشل",        className: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400" },
  pending: { label: "Pending", labelAr: "معلق",       className: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400" },
}

// ─────────────────────────────────────────────────────────────────────────────
// KPI card sub-component
// ─────────────────────────────────────────────────────────────────────────────
function KpiCard({ k, isRtl }: { k: typeof kpisOperational[number]; isRtl: boolean }) {
  const s = toneStyles[k.tone]
  return (
    <Card className={cn("relative overflow-hidden ring-1", s.ring)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className={cn("flex items-center justify-center size-9 rounded-lg shrink-0", s.bg)}>
            <k.icon className={cn("size-4", s.text)} />
          </div>
          {"delta" in k && k.delta && (
            <span className={cn(
              "inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums font-mono px-1.5 py-0.5 rounded-md",
              k.delta.up ? "bg-red-500/10 text-red-700 dark:text-red-400" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            )}>
              {k.delta.up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {k.delta.value}
            </span>
          )}
        </div>
        <p className="text-[12px] font-medium text-muted-foreground">
          {isRtl ? k.labelAr : k.label}
        </p>
        <p className="text-2xl font-bold tracking-tight text-foreground mt-1 font-mono tabular-nums">
          {k.value}
        </p>
        <p className="text-[11px] text-muted-foreground mt-1 truncate">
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

  const now = new Date().toLocaleDateString(isRtl ? "ar-SA" : "en-GB", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  })

  const [queueTab, setQueueTab] = React.useState<"all" | "kitchen" | "branch" | "partial" | "exception" | "adjustment">("all")
  const filteredQueue = queueTab === "all" ? workQueue : workQueue.filter((w) => w.type === queueTab)

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1500px]">

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {isRtl ? "عمليات المخزون" : "Inventory Operations"}
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">{now}</p>
      </div>

      {/* Critical alert banner */}
      <Alert className="border-red-500/40 bg-red-500/[0.06] text-red-700 dark:text-red-400 [&>svg]:text-red-600 dark:[&>svg]:text-red-400">
        <AlertOctagon className="size-4" />
        <AlertTitle className="text-sm font-semibold">
          {isRtl ? "تتطلب اهتماماً فورياً" : "Requires immediate attention"}
        </AlertTitle>
        <AlertDescription className="text-xs text-red-600/90 dark:text-red-400/80 mt-0.5">
          {isRtl
            ? "٢ دفعة منتهية الصلاحية في التبريد · ٢ استثناءات توصيل أقدم من ٤٨ ساعة · فاتورة شراء واحدة فشلت في الإرسال إلى المالية"
            : "2 expired batches in cold storage · 2 delivery exceptions older than 48 h · 1 purchase invoice failed to push to Finance"}
        </AlertDescription>
      </Alert>

      {/* ── Row 1: Operational KPIs (4 cards) ── */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">
          {isRtl ? "الملخص التشغيلي" : "Operational Summary"}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpisOperational.map((k) => <KpiCard key={k.label} k={k} isRtl={isRtl} />)}
        </div>
      </div>

      {/* ── Row 2: Alert KPIs (3 cards) ── */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-3">
          {isRtl ? "تنبيهات المخزون" : "Inventory Alerts"}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {kpisAlerts.map((k) => <KpiCard key={k.label} k={k} isRtl={isRtl} />)}
        </div>
      </div>

      {/* ── Row 3: Primary Work Queue — full width ── */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <CardTitle className="text-base">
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
            className="mt-4 overflow-x-auto"
          >
            <TabsList className="h-9 bg-muted/60 gap-0.5 w-max min-w-full overflow-x-auto">
              {([
                ["all",        isRtl ? "الكل"       : "All",         workQueue.length],
                ["kitchen",    isRtl ? "مطبخ"       : "Kitchen",     workQueue.filter(w => w.type === "kitchen").length],
                ["branch",     isRtl ? "فروع"       : "Branch",      workQueue.filter(w => w.type === "branch").length],
                ["partial",    isRtl ? "جزئي"       : "Partial",     workQueue.filter(w => w.type === "partial").length],
                ["exception",  isRtl ? "استثناءات"  : "Exceptions",  workQueue.filter(w => w.type === "exception").length],
                ["adjustment", isRtl ? "تسويات"     : "Adjustments", workQueue.filter(w => w.type === "adjustment").length],
              ] as [string, string, number][]).map(([val, lbl, count]) => (
                <TabsTrigger key={val} value={val} className="text-xs h-7 px-3 gap-1.5">
                  {lbl}
                  {count > 0 && (
                    <Badge variant="secondary" className="h-4 text-[10px] px-1 min-w-[16px] font-mono">
                      {count}
                    </Badge>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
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
            <Table>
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
                      <TableCell className="font-mono text-xs ps-6 tabular-nums text-foreground font-medium">
                        {w.ref}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium text-foreground leading-tight">
                          {isRtl ? w.titleAr : w.title}
                        </div>
                        <div className="text-[12px] text-muted-foreground mt-0.5">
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
                        <Badge variant={p.variant} className="text-[11px] px-2 h-5">
                          {isRtl ? p.labelAr : p.label}
                        </Badge>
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* Inventory risk */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertCircle className="size-4 text-amber-600 dark:text-amber-400" />
                  {isRtl ? "مخاطر المخزون" : "Inventory Risk"}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {isRtl ? `${risks.length} عناصر تتطلب مراجعة` : `${risks.length} items require review`}
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                {isRtl ? "عرض الكل" : "View all"}
                <Chevron className="size-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {risks.map((r) => {
                const c = riskCfg[r.kind]
                return (
                  <div key={r.id} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/40 transition-colors cursor-pointer">
                    <div className={cn("flex items-center justify-center size-7 rounded-lg shrink-0 mt-0.5 ring-1 ring-inset ring-black/5 dark:ring-white/5", c.bg)}>
                      <c.icon className={cn("size-3.5", c.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">
                        {isRtl ? r.titleAr : r.title}
                      </p>
                      <p className={cn("text-[11px] mt-0.5 font-medium", c.color)}>
                        {isRtl ? r.detailAr : r.detail}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                        {isRtl ? r.metaAr : r.meta}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Documents & Finance */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm flex items-center gap-2">
                  <DollarSign className="size-4 text-muted-foreground" />
                  {isRtl ? "المستندات والمالية" : "Documents & Finance"}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {isRtl ? "آخر دفعات إلى نظام المالية" : "Latest pushes to Finance system"}
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                {isRtl ? "الكل" : "All"}
                <Chevron className="size-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {documents.map((d) => {
                const s = docStatusCfg[d.status]
                const Icon = d.type === "invoice" ? FileText : Truck
                return (
                  <div key={d.ref} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors">
                    <div className="flex items-center justify-center size-7 rounded-lg bg-muted shrink-0">
                      <Icon className="size-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-mono text-xs font-medium tabular-nums text-foreground">{d.ref}</span>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {isRtl ? d.partyAr : d.party}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-xs font-semibold font-mono tabular-nums text-foreground">{d.amount}</span>
                      <Badge variant="outline" className={cn("h-4 text-[10px] px-1.5", s.className)}>
                        {isRtl ? s.labelAr : s.label}
                      </Badge>
                    </div>
                  </div>
                )
              })}
            </div>
            <Separator />
            <div className="px-4 py-2.5 flex items-center justify-between bg-red-500/[0.04]">
              <span className="text-[12px] text-red-700 dark:text-red-400 flex items-center gap-1.5 font-medium">
                <XCircle className="size-3.5" />
                {isRtl ? "١ فاتورة فشل إرسالها" : "1 invoice failed to push"}
              </span>
              <Button variant="link" size="sm" className="h-auto p-0 text-[12px] text-red-600 dark:text-red-400 font-semibold">
                {isRtl ? "مراجعة" : "Review"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Row 5: Recent Activity — full width ── */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <RefreshCw className="size-4 text-muted-foreground" />
              {isRtl ? "النشاط الأخير" : "Recent Activity"}
            </CardTitle>
            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
              {isRtl ? "عرض الكل" : "View all"}
              <Chevron className="size-3" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {activity.map((a) => {
              const Icon = activityIcon[a.kind]
              const dot =
                a.status === "ok"   ? "bg-emerald-500" :
                a.status === "warn" ? "bg-amber-500"   : "bg-sky-500"
              return (
                <div key={a.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/40 transition-colors">
                  <div className="flex items-center justify-center size-8 rounded-full bg-muted shrink-0">
                    <Icon className="size-3.5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-foreground leading-snug">
                      {isRtl ? a.titleAr : a.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{a.ref}</span>
                    <span className="text-[11px] text-muted-foreground">{isRtl ? a.timeAr : a.time}</span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px] px-2 gap-1.5",
                        a.status === "ok"   && "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                        a.status === "warn" && "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                        a.status === "info" && "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
                      )}
                    >
                      <span className={cn("size-1.5 rounded-full", dot)} />
                      {a.status === "ok"   ? (isRtl ? "مكتمل"  : "Success") :
                       a.status === "warn" ? (isRtl ? "تحذير"  : "Warning") :
                                            (isRtl ? "معلومة" : "Info")}
                    </Badge>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

    </div>
  )
}
