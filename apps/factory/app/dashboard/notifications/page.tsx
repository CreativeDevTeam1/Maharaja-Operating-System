"use client"

import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BadgeAlert,
  BellOff,
  Bell,
  BookOpen,
  Building2,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Filter,
  Flag,
  Inbox,
  MailOpen,
  ReceiptText,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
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
  EmptyState,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  notify,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

type NotificationKind = "info" | "success" | "warning" | "urgent"
type NotificationSource = "Inventory" | "Alerts" | "Documents" | "Approvals" | "System"
type Priority = "Critical" | "High" | "Normal" | "Low"

type Notification = {
  id: string
  kind: NotificationKind
  source: NotificationSource
  priority: Priority
  title: string
  titleAr: string
  message: string
  messageAr: string
  time: string
  timestamp: string
  unread: boolean
  href: string
  category?: string
}

const seedNotifications: Notification[] = [
  {
    id: "N-7102",
    kind: "urgent",
    source: "Documents",
    priority: "Critical",
    title: "Finance push failed for INV-9913",
    titleAr: "فشل الدفع المالي لـ INV-9913",
    message: "PurchaseInvoice INV-9913 failed 3× with gateway timeout (504). Retry from the Financial Push Log.",
    messageAr: "فشل ترحيل فاتورة الشراء INV-9913 ثلاث مرات بسبب مهلة 504. أعد المحاولة من سجل الدفع المالي.",
    time: "5 min ago",
    timestamp: "25/05/2026, 09:55",
    unread: true,
    href: "/dashboard/inventory/documents-finance-status?tab=push-log",
    category: "Finance push failure",
  },
  {
    id: "N-7099",
    kind: "warning",
    source: "Alerts",
    priority: "High",
    title: "Low stock — Olive Oil Extra Virgin · 5L",
    titleAr: "مخزون منخفض — زيت زيتون بكر · 5L",
    message: "Stock dropped to 3,200 g, below the 5,000 g reorder threshold.",
    messageAr: "انخفض المخزون إلى 3,200 جرام، تحت عتبة إعادة الطلب البالغة 5,000 جرام.",
    time: "12 min ago",
    timestamp: "25/05/2026, 09:48",
    unread: true,
    href: "/dashboard/inventory/alerts-monitoring?category=LOW_STOCK",
    category: "Low stock",
  },
  {
    id: "N-7098",
    kind: "warning",
    source: "Alerts",
    priority: "High",
    title: "Near-expiry — Batch B-3398",
    titleAr: "قرب الصلاحية — دفعة B-3398",
    message: "Heavy Cream batch B-3398 expires in 12 days. FEFO dispatch recommended.",
    messageAr: "دفعة الكريمة B-3398 تنتهي خلال 12 يوما. يوصى بالصرف بنظام FEFO.",
    time: "38 min ago",
    timestamp: "25/05/2026, 09:22",
    unread: true,
    href: "/dashboard/inventory/alerts-monitoring?category=NEAR_EXPIRY",
    category: "Near-expiry batch",
  },
  {
    id: "N-7094",
    kind: "urgent",
    source: "Alerts",
    priority: "Critical",
    title: "Expired batch — B-3318 still in stock",
    titleAr: "دفعة منتهية — B-3318 لا تزال في المخزون",
    message: "Cream Cheese batch B-3318 expired 3 days ago. Quarantine and open an adjustment.",
    messageAr: "دفعة كريم تشيز B-3318 انتهت قبل 3 أيام. ضعها في الحجر وافتح تسوية.",
    time: "1 h ago",
    timestamp: "25/05/2026, 08:42",
    unread: true,
    href: "/dashboard/inventory/alerts-monitoring?category=EXPIRED",
    category: "Expired",
  },
  {
    id: "N-7088",
    kind: "success",
    source: "Inventory",
    priority: "Normal",
    title: "Goods receipt saved · GR-4421",
    titleAr: "تم حفظ استلام البضاعة · GR-4421",
    message: "Saffron Strands and 2 other SKUs received from Gulf Supply Co.",
    messageAr: "تم استلام زعفران خيوط و2 صنف آخر من شركة الخليج للإمداد.",
    time: "2 h ago",
    timestamp: "25/05/2026, 07:48",
    unread: false,
    href: "/dashboard/inventory/goods-receipts/saved",
    category: "Goods Receipt",
  },
  {
    id: "N-7082",
    kind: "success",
    source: "Inventory",
    priority: "Normal",
    title: "Dispatch recorded · KR-2034",
    titleAr: "تم تسجيل الصرف · KR-2034",
    message: "48,000 g Heavy Cream dispatched to Main Kitchen.",
    messageAr: "تم صرف 48,000 جرام كريمة إلى المطبخ الرئيسي.",
    time: "3 h ago",
    timestamp: "25/05/2026, 06:50",
    unread: false,
    href: "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result",
    category: "Kitchen dispatch",
  },
  {
    id: "N-7079",
    kind: "info",
    source: "Approvals",
    priority: "Normal",
    title: "Inventory adjustment approved",
    titleAr: "تم اعتماد تسوية المخزون",
    message: "GM approved ADJ-20260525-DEMO. Stock deduction posted, finance push triggered.",
    messageAr: "اعتمد المدير العام التسوية ADJ-20260525-DEMO. تم خصم المخزون وتشغيل الدفع المالي.",
    time: "4 h ago",
    timestamp: "25/05/2026, 05:54",
    unread: false,
    href: "/dashboard/inventory/inventory-adjustment/approval-status",
    category: "Adjustment approval",
  },
  {
    id: "N-7068",
    kind: "warning",
    source: "Alerts",
    priority: "High",
    title: "Delivery variance — DL-2207",
    titleAr: "انحراف توصيل — DL-2207",
    message: "Branch Riyadh-01 reported -3,500 g vs. dispatched. Reconcile or escalate.",
    messageAr: "أفاد فرع الرياض-01 بانحراف -3,500 جرام مقارنة بالمصروف. قم بالتسوية أو التصعيد.",
    time: "Yesterday",
    timestamp: "24/05/2026, 19:48",
    unread: false,
    href: "/dashboard/inventory/alerts-monitoring?category=DELIVERY_EXCEPTION",
    category: "Delivery exception",
  },
  {
    id: "N-7061",
    kind: "warning",
    source: "Alerts",
    priority: "Critical",
    title: "Partial delivery >48h — KR-2025",
    titleAr: "توصيل جزئي >48س — KR-2025",
    message: "Spices Kitchen request partial for 55 h. 14,000 g remaining on DL-2203.",
    messageAr: "طلب مطبخ التوابل جزئي منذ 55 ساعة. متبقي 14,000 جرام على DL-2203.",
    time: "Yesterday",
    timestamp: "24/05/2026, 16:08",
    unread: false,
    href: "/dashboard/inventory/alerts-monitoring?category=DELIVERY_PARTIAL_48H",
    category: "Partial delivery",
  },
  {
    id: "N-7054",
    kind: "info",
    source: "Approvals",
    priority: "Normal",
    title: "Employee consumption approved",
    titleAr: "تم اعتماد استهلاك الموظفين",
    message: "GM approved 4 daily consumption lines (1,200 g coffee, 800 g sugar, …).",
    messageAr: "اعتمد المدير العام 4 بنود استهلاك يومي (1,200 جرام بن، 800 جرام سكر، …).",
    time: "Yesterday",
    timestamp: "24/05/2026, 14:32",
    unread: false,
    href: "/dashboard/inventory/employee-consumption-record/approval-status",
    category: "Consumption approval",
  },
  {
    id: "N-7048",
    kind: "warning",
    source: "Alerts",
    priority: "High",
    title: "WAC spike — Saffron Strands",
    titleAr: "ارتفاع WAC — زعفران خيوط",
    message: "New WAC SAR 28.41 is +18.4% above 30-day average. Review with Purchasing.",
    messageAr: "WAC الجديد SAR 28.41 أعلى بنسبة +18.4% من متوسط 30 يوما. راجع مع المشتريات.",
    time: "Yesterday",
    timestamp: "24/05/2026, 13:08",
    unread: false,
    href: "/dashboard/inventory/alerts-monitoring?category=WAC_SPIKE",
    category: "WAC spike",
  },
  {
    id: "N-7039",
    kind: "info",
    source: "System",
    priority: "Low",
    title: "Theme preference updated",
    titleAr: "تم تحديث تفضيل الثيم",
    message: "Dark mode is now active for this account.",
    messageAr: "الوضع الداكن مفعل الآن لهذا الحساب.",
    time: "2 days ago",
    timestamp: "23/05/2026, 22:11",
    unread: false,
    href: "/dashboard/settings",
    category: "System",
  },
  {
    id: "N-7022",
    kind: "success",
    source: "Documents",
    priority: "Normal",
    title: "PurchaseInvoice pushed · INV-9908",
    titleAr: "تم ترحيل فاتورة الشراء · INV-9908",
    message: "Spice Route Co. invoice SAR 8,420 pushed to finance successfully.",
    messageAr: "تم ترحيل فاتورة Spice Route Co. بقيمة SAR 8,420 إلى المالية بنجاح.",
    time: "2 days ago",
    timestamp: "23/05/2026, 10:30",
    unread: false,
    href: "/dashboard/inventory/documents-finance-status",
    category: "Finance push success",
  },
]

const kindIconMap: Record<NotificationKind, React.ElementType> = {
  info: BadgeAlert,
  success: CheckCircle2,
  warning: TriangleAlert,
  urgent: ShieldAlert,
}

const sourceIconMap: Record<NotificationSource, React.ElementType> = {
  Inventory: Truck,
  Alerts: BadgeAlert,
  Documents: ReceiptText,
  Approvals: CheckCheck,
  System: Settings,
}

function kindRingClass(kind: NotificationKind) {
  if (kind === "urgent") return "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400"
  if (kind === "warning") return "bg-yellow-500/10 text-yellow-700 ring-yellow-500/20 dark:text-yellow-400"
  if (kind === "success") return "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400"
  return "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400"
}

function priorityBadgeClass(priority: Priority) {
  if (priority === "Critical") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
  if (priority === "High") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
  if (priority === "Low") return "border-border bg-muted text-muted-foreground"
  return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400"
}

function isToday(timestamp: string) {
  return timestamp.startsWith("25/05/2026")
}

function isThisWeek(timestamp: string) {
  return timestamp.startsWith("25/05/2026") || timestamp.startsWith("24/05/2026") || timestamp.startsWith("23/05/2026")
}

export default function NotificationsPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [rows, setRows] = React.useState<Notification[]>(seedNotifications)
  const [tab, setTab] = React.useState<"all" | "unread" | "alerts" | "operations" | "approvals" | "documents" | "system">("all")
  const [priority, setPriority] = React.useState<Priority | "all">("all")
  const [source, setSource] = React.useState<NotificationSource | "all">("all")
  const [search, setSearch] = React.useState("")
  const [unreadOnly, setUnreadOnly] = React.useState(false)
  const [selectedId, setSelectedId] = React.useState<string>(seedNotifications[0]?.id ?? "")

  const filteredRows = React.useMemo(() => {
    return rows.filter((row) => {
      if (tab === "unread" && !row.unread) return false
      if (tab === "alerts" && row.source !== "Alerts") return false
      if (tab === "operations" && row.source !== "Inventory") return false
      if (tab === "approvals" && row.source !== "Approvals") return false
      if (tab === "documents" && row.source !== "Documents") return false
      if (tab === "system" && row.source !== "System") return false
      if (priority !== "all" && row.priority !== priority) return false
      if (source !== "all" && row.source !== source) return false
      if (unreadOnly && !row.unread) return false
      if (search.trim()) {
        const haystack = `${row.id} ${row.title} ${row.titleAr} ${row.message} ${row.messageAr} ${row.category ?? ""}`.toLowerCase()
        if (!haystack.includes(search.trim().toLowerCase())) return false
      }
      return true
    })
  }, [rows, tab, priority, source, search, unreadOnly])

  const selected = React.useMemo(
    () => filteredRows.find((row) => row.id === selectedId) ?? filteredRows[0] ?? rows[0],
    [filteredRows, selectedId, rows],
  )

  React.useEffect(() => {
    if (filteredRows.length === 0) return
    if (!filteredRows.find((row) => row.id === selectedId)) {
      setSelectedId(filteredRows[0].id)
    }
  }, [filteredRows, selectedId])

  const unreadCount = rows.filter((row) => row.unread).length
  const urgentCount = rows.filter((row) => row.kind === "urgent" || row.priority === "Critical").length
  const todayCount = rows.filter((row) => isToday(row.timestamp)).length
  const weekCount = rows.filter((row) => isThisWeek(row.timestamp)).length

  function markAsRead(id: string) {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, unread: false } : row)))
  }
  function markAllRead() {
    setRows((prev) => prev.map((row) => ({ ...row, unread: false })))
    notify.success(t("All notifications marked as read", "تم تعليم كل الإشعارات كمقروءة"))
  }
  function dismiss(id: string) {
    setRows((prev) => prev.filter((row) => row.id !== id))
    notify.info(t("Notification dismissed", "تم إزالة الإشعار"))
  }

  function priorityLabel(value: Priority) {
    if (value === "Critical") return t("Critical", "حرجة")
    if (value === "High") return t("High", "عالية")
    if (value === "Low") return t("Low", "منخفضة")
    return t("Normal", "عادية")
  }

  function sourceLabel(value: NotificationSource) {
    const map: Record<NotificationSource, string> = {
      Inventory: t("Inventory", "المخزون"),
      Alerts: t("Alerts", "التنبيهات"),
      Documents: t("Documents", "المستندات"),
      Approvals: t("الاعتمادات", "الاعتمادات"),
      System: t("System", "النظام"),
    }
    return map[value]
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20 text-blue-700 dark:text-blue-400">
            <Bell className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Notifications", "الإشعارات")}
              </h1>
              {unreadCount > 0 && (
                <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                  {t(`${unreadCount} unread`, `${unreadCount} غير مقروء`)}
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Operational events, alerts, approvals, document push results, and system messages.",
                "الأحداث التشغيلية والتنبيهات والاعتمادات ونتائج الترحيل ورسائل النظام.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Dashboard", "العودة إلى لوحة التحكم")}
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/settings">
              <Settings className="size-3.5" />
              {t("Notification settings", "إعدادات الإشعارات")}
            </a>
          </Button>
          <Button size="sm" onClick={markAllRead} disabled={unreadCount === 0}>
            <CheckCheck className="size-3.5" />
            {t("Mark all read", "تعليم الكل كمقروء")}
          </Button>
        </div>
      </div>

      {urgentCount > 0 && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <ShieldAlert className="size-4" />
          <AlertTitle>{t("Urgent notifications need attention", "هناك إشعارات حرجة تتطلب اهتماما")}</AlertTitle>
          <AlertDescription>
            {t(
              `${urgentCount} urgent or critical notification${urgentCount === 1 ? "" : "s"} are open. Review them before continuing other workflows.`,
              `${urgentCount} إشعار عاجل أو حرج مفتوح. راجعها قبل متابعة المهام الأخرى.`,
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Unread", "غير مقروء")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-blue-700 dark:text-blue-400">{unreadCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Urgent / critical", "عاجل / حرج")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">{urgentCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Today", "اليوم")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{todayCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("This week", "هذا الأسبوع")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{weekCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Filter className="size-4 text-muted-foreground" />
            {t("Filters", "الفلاتر")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Search and filter notifications by priority, source, or read state.", "ابحث وصفِّ الإشعارات حسب الأولوية أو المصدر أو حالة القراءة.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Search", "بحث")}</Label>
              <div className="relative">
                <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("Title, message, ID …", "العنوان أو الرسالة أو الرقم…")}
                  className="ps-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Priority", "الأولوية")}</Label>
              <Select value={priority} onValueChange={(value) => setPriority(value as Priority | "all")}>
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
              <Label className="text-xs">{t("Source", "المصدر")}</Label>
              <Select value={source} onValueChange={(value) => setSource(value as NotificationSource | "all")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All sources", "كل المصادر")}</SelectItem>
                  <SelectItem value="Inventory">{t("Inventory", "المخزون")}</SelectItem>
                  <SelectItem value="Alerts">{t("Alerts", "التنبيهات")}</SelectItem>
                  <SelectItem value="Documents">{t("Documents", "المستندات")}</SelectItem>
                  <SelectItem value="Approvals">{t("Approvals", "الاعتمادات")}</SelectItem>
                  <SelectItem value="System">{t("System", "النظام")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <label className="flex h-9 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                <Switch checked={unreadOnly} onCheckedChange={setUnreadOnly} />
                {t("Unread only", "غير المقروءة فقط")}
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs + feed */}
      <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
        <TabsList className="flex h-auto w-full flex-wrap gap-1 bg-muted/40 p-1">
          <TabsTrigger value="all" className="gap-1.5">
            <Inbox className="size-3.5" />
            {t("All", "الكل")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{rows.length}</span>
          </TabsTrigger>
          <TabsTrigger value="unread" className="gap-1.5">
            <Bell className="size-3.5" />
            {t("Unread", "غير مقروء")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{unreadCount}</span>
          </TabsTrigger>
          <TabsTrigger value="alerts" className="gap-1.5">
            <BadgeAlert className="size-3.5" />
            {t("Alerts", "التنبيهات")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{rows.filter((r) => r.source === "Alerts").length}</span>
          </TabsTrigger>
          <TabsTrigger value="operations" className="gap-1.5">
            <Truck className="size-3.5" />
            {t("Operations", "العمليات")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{rows.filter((r) => r.source === "Inventory").length}</span>
          </TabsTrigger>
          <TabsTrigger value="approvals" className="gap-1.5">
            <CheckCheck className="size-3.5" />
            {t("Approvals", "الاعتمادات")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{rows.filter((r) => r.source === "Approvals").length}</span>
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-1.5">
            <ReceiptText className="size-3.5" />
            {t("Documents", "المستندات")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{rows.filter((r) => r.source === "Documents").length}</span>
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-1.5">
            <Settings className="size-3.5" />
            {t("System", "النظام")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{rows.filter((r) => r.source === "System").length}</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Feed */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Inbox className="size-4 text-muted-foreground" />
                {t("Notification feed", "قائمة الإشعارات")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  `Showing ${filteredRows.length} of ${rows.length} notifications.`,
                  `عرض ${filteredRows.length} من ${rows.length} إشعارا.`,
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {filteredRows.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={Bell}
                    title={t("You're all caught up", "لقد لحقت بكل شيء")}
                    description={t("No notifications match the current filters.", "لا توجد إشعارات مطابقة للفلاتر.")}
                  />
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {filteredRows.map((row) => {
                    const Icon = kindIconMap[row.kind]
                    const SourceIcon = sourceIconMap[row.source]
                    const isSelected = selected?.id === row.id
                    return (
                      <li key={row.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(row.id)
                            if (row.unread) markAsRead(row.id)
                          }}
                          className={cn(
                            "group flex w-full items-start gap-3 px-3 py-3 text-start transition-colors hover:bg-muted/40 sm:px-4",
                            row.unread && "bg-blue-500/[0.04]",
                            isSelected && "ring-1 ring-inset ring-blue-500/40",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
                              kindRingClass(row.kind),
                            )}
                          >
                            <Icon className="size-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className={cn("text-sm", row.unread ? "font-semibold text-foreground" : "text-foreground/90")}>
                                {isRtl ? row.titleAr : row.title}
                              </p>
                              {row.unread && <span className="size-1.5 shrink-0 rounded-full bg-blue-500" aria-hidden />}
                              <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(row.priority))}>
                                <Flag className="me-1 size-3" />
                                {priorityLabel(row.priority)}
                              </Badge>
                              <Badge variant="outline" className="h-5 text-[10px]">
                                <SourceIcon className="me-1 size-3" />
                                {sourceLabel(row.source)}
                              </Badge>
                              {row.category && (
                                <span className="text-[11px] text-muted-foreground">· {row.category}</span>
                              )}
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                              {isRtl ? row.messageAr : row.message}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                              <Clock className="size-3" />
                              <span>{row.time}</span>
                              <span className="text-border">·</span>
                              <span>{row.timestamp}</span>
                              <span className="text-border">·</span>
                              <span>{row.id}</span>
                            </div>
                          </div>
                          <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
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
                            kindRingClass(selected.kind),
                          )}
                        >
                          {React.createElement(kindIconMap[selected.kind], { className: "size-3.5" })}
                        </span>
                        <span className="truncate">{isRtl ? selected.titleAr : selected.title}</span>
                      </CardTitle>
                      <CardDescription className="mt-1 text-xs">
                        <span className="font-mono font-semibold">{selected.id}</span> · {selected.timestamp}
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(selected.priority))}>
                      {priorityLabel(selected.priority)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-md border border-border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">{t("Message", "الرسالة")}</p>
                    <p className="mt-1 text-sm text-foreground">{isRtl ? selected.messageAr : selected.message}</p>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="rounded-md border border-border bg-background p-2.5">
                      <p className="text-[11px] text-muted-foreground">{t("Source", "المصدر")}</p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium">
                        {React.createElement(sourceIconMap[selected.source], { className: "size-3.5" })}
                        {sourceLabel(selected.source)}
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-background p-2.5">
                      <p className="text-[11px] text-muted-foreground">{t("Category", "الفئة")}</p>
                      <p className="mt-1 text-xs font-medium">{selected.category ?? "—"}</p>
                    </div>
                    <div className="rounded-md border border-border bg-background p-2.5">
                      <p className="text-[11px] text-muted-foreground">{t("Time", "الوقت")}</p>
                      <p className="mt-1 font-mono text-xs">{selected.timestamp}</p>
                    </div>
                    <div className="rounded-md border border-border bg-background p-2.5">
                      <p className="text-[11px] text-muted-foreground">{t("Read state", "حالة القراءة")}</p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium">
                        {selected.unread ? (
                          <>
                            <span className="size-1.5 rounded-full bg-blue-500" />
                            {t("Unread", "غير مقروء")}
                          </>
                        ) : (
                          <>
                            <MailOpen className="size-3.5 text-muted-foreground" />
                            {t("Read", "مقروء")}
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <Separator className="my-1" />

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Button className="gap-1.5" asChild>
                      <a href={selected.href} onClick={() => markAsRead(selected.id)}>
                        <ArrowUpRight className="size-3.5" />
                        {t("View", "عرض")}
                      </a>
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-1.5"
                      disabled={!selected.unread}
                      onClick={() => markAsRead(selected.id)}
                    >
                      <MailOpen className="size-3.5" />
                      {t("Mark as read", "تعليم كمقروء")}
                    </Button>
                    {selected.source === "Alerts" && (
                      <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
                        <a href="/dashboard/inventory/alerts-monitoring">
                          <BadgeAlert className="size-3.5" />
                          {t("Open Alerts & Monitoring", "فتح التنبيهات والمراقبة")}
                        </a>
                      </Button>
                    )}
                    {selected.source === "Documents" && (
                      <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
                        <a href="/dashboard/inventory/documents-finance-status">
                          <ReceiptText className="size-3.5" />
                          {t("Open Documents & Finance", "فتح المستندات والمالية")}
                        </a>
                      </Button>
                    )}
                    {selected.source === "Inventory" && (
                      <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
                        <a href="/dashboard/inventory">
                          <BookOpen className="size-3.5" />
                          {t("Open Inventory Workspace", "فتح مساحة عمل المخزون")}
                        </a>
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="gap-1.5 sm:col-span-2"
                      onClick={() => dismiss(selected.id)}
                    >
                      <BellOff className="size-3.5" />
                      {t("Dismiss", "إزالة")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="xl:sticky xl:top-20">
                <CardContent className="p-6 text-center text-xs text-muted-foreground">
                  {t("Select a notification to see details.", "اختر إشعارا لعرض التفاصيل.")}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Sparkles className="size-4 text-muted-foreground" />
                  {t("Suggested next steps", "خطوات مقترحة")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t("Common follow-ups based on recent notifications.", "متابعات شائعة بناء على الإشعارات الأخيرة.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                  <a href="/dashboard/inventory/alerts-monitoring">
                    <BadgeAlert className="size-3.5" />
                    {t("Review open alerts", "مراجعة التنبيهات المفتوحة")}
                  </a>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                  <a href="/dashboard/inventory/documents-finance-status?tab=push-log">
                    <AlertCircle className="size-3.5" />
                    {t("Retry failed finance pushes", "إعادة المحاولات الفاشلة للمالية")}
                  </a>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                  <a href="/dashboard/inventory/kitchen-dispatch-queue">
                    <Truck className="size-3.5" />
                    {t("Process kitchen dispatch queue", "معالجة قائمة صرف المطبخ")}
                  </a>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                  <a href="/dashboard/suppliers">
                    <Building2 className="size-3.5" />
                    {t("Review suppliers", "مراجعة الموردين")}
                  </a>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                  <a href="/dashboard/settings">
                    <Settings className="size-3.5" />
                    {t("Configure notification settings", "إعدادات الإشعارات")}
                  </a>
                </Button>
                <Separator />
                <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                  <a href="https://example.com" rel="noreferrer">
                    <ExternalLink className="size-3.5" />
                    {t("Notification policy docs", "وثائق سياسة الإشعارات")}
                  </a>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </Tabs>
    </div>
  )
}
