"use client"

import * as React from "react"
import {
  PackageCheck,
  PackageOpen,
  Truck,
  Utensils,
  Building2,
  UserMinus,
  SlidersHorizontal,
  AlertTriangle,
  AlertCircle,
  AlertOctagon,
  Calendar,
  TrendingUp,
  FileWarning,
  FileText,
  FileStack,
  ReceiptText,
  BookOpen,
  BarChart3,
  ChevronRight,
  ChevronLeft,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Upload,
  DollarSign,
  CircleDashed,
  Hourglass,
  BadgeAlert,
  Boxes,
  ArrowUpRight,
  Flame,
  Snowflake,
  Wheat,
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
  Tabs,
  TabsContent,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"
import { ResponsiveTabsList } from "../../../components/responsive-tabs-list"

// ─────────────────────────────────────────────────────────────────────────────
// Tone helpers
// ─────────────────────────────────────────────────────────────────────────────
type Tone = "default" | "warning" | "danger" | "success" | "info" | "muted"

const toneBadge: Record<Tone, string> = {
  default: "border-border bg-muted text-foreground",
  muted:   "border-border bg-muted text-muted-foreground",
  success: "border-green-500/15 bg-green-500/[0.05] text-green-700 dark:text-green-500",
  warning: "border-yellow-500/15  bg-yellow-500/[0.05]  text-yellow-700  dark:text-yellow-500",
  danger:  "border-red-500/15    bg-red-500/[0.05]    text-red-700    dark:text-red-500",
  info:    "border-blue-500/15    bg-blue-500/[0.05]    text-blue-700    dark:text-blue-500",
}

const toneIcon: Record<Tone, string> = {
  default: "bg-muted text-muted-foreground",
  muted:   "bg-muted text-muted-foreground",
  success: "bg-green-500/[0.08] text-green-600 dark:text-green-500",
  warning: "bg-yellow-500/[0.08]  text-yellow-600   dark:text-yellow-500",
  danger:  "bg-red-500/[0.08]    text-red-600     dark:text-red-500",
  info:    "bg-blue-500/[0.08]    text-blue-600     dark:text-blue-500",
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared row component
// ─────────────────────────────────────────────────────────────────────────────
function ItemRow({
  icon: Icon,
  label,
  meta,
  right,
  tone = "default",
  onClick,
}: {
  icon?: React.ElementType
  label: string
  meta?: string
  right?: React.ReactNode
  tone?: Tone
  onClick?: () => void
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-3 sm:py-3.5 border-b border-border last:border-0 transition-colors",
        onClick ? "cursor-pointer hover:bg-muted/40" : "",
      )}
      onClick={onClick}
    >
      {Icon && (
        <div className={cn("flex items-center justify-center size-8 rounded-lg shrink-0", toneIcon[tone])}>
          <Icon className="size-4" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate rtl:text-right">{label}</p>
        {meta && <p className="text-xs text-muted-foreground mt-0.5 truncate rtl:text-right">{meta}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Empty tab state
// ─────────────────────────────────────────────────────────────────────────────
function EmptyTab({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center gap-2">
      <div className="flex items-center justify-center size-10 rounded-full bg-muted">
        <CheckCircle2 className="size-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Alert card — used in Alerts section
// ─────────────────────────────────────────────────────────────────────────────
function AlertCard({
  icon: Icon,
  title,
  count,
  tone,
  children,
  actionLabel,
  actionHref,
}: {
  icon: React.ElementType
  title: string
  count: number
  tone: Tone
  children: React.ReactNode
  actionLabel: string
  actionHref?: string
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">{title}</CardTitle>
          <div className={cn("flex items-center justify-center size-9 rounded-lg shrink-0", toneIcon[tone])}>
            <Icon className="size-4" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="!px-0 flex flex-col flex-1">
        <div className="flex-1">{children}</div>
        <div className="px-3 sm:px-4 lg:px-6 mt-auto pt-6 sm:pt-8 pb-3 sm:pb-4">
          <Button variant="outline" size="sm" className="w-full h-9 text-xs gap-1.5" asChild={!!actionHref}>
            {actionHref ? (
              <a href={actionHref}>
                {actionLabel}
                <ArrowUpRight className="size-3.5" />
              </a>
            ) : (
              <>
                {actionLabel}
                <ArrowUpRight className="size-3.5" />
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Document card
// ─────────────────────────────────────────────────────────────────────────────
function DocCard({
  icon: Icon,
  title,
  description,
  children,
  actionLabel,
}: {
  icon: React.ElementType
  title: string
  description: string
  children: React.ReactNode
  actionLabel?: string
}) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-sm">{title}</CardTitle>
            <CardDescription className="text-[11px] mt-0.5">{description}</CardDescription>
          </div>
          <div className="flex items-center justify-center size-9 rounded-lg bg-muted shrink-0">
            <Icon className="size-4 text-muted-foreground" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="!px-0 flex flex-col flex-1">
        <div className="flex-1">{children}</div>
        {actionLabel && (
          <div className="px-3 sm:px-4 lg:px-6 mt-auto pt-6 sm:pt-8 pb-3 sm:pb-4">
            <Button variant="outline" size="sm" className="w-full h-9 text-xs gap-1.5">
              {actionLabel}
              <ChevronRight className="size-3.5 rtl:hidden" />
              <ChevronLeft  className="size-3.5 ltr:hidden" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────
export default function InventoryWorkspacePage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => isRtl ? ar : en

  // Tab state for each section
  const [grTab, setGrTab] = React.useState("receipt-lines")
  const [kdTab, setKdTab] = React.useState("approved-requests")
  const [bdTab, setBdTab] = React.useState("gm-approved")
  const [ecTab, setEcTab] = React.useState("todays-records")
  const [iaTab, setIaTab] = React.useState("pending")

  const now = new Date().toLocaleDateString(isRtl ? "ar-EG-u-ca-gregory-nu-latn" : "en-GB", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  })

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-10 sm:space-y-14 lg:space-y-20" dir={isRtl ? "rtl" : "ltr"}>

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-2 sm:gap-4 flex-wrap">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground rtl:text-right">
            {t("Inventory Workspace", "مساحة عمل المخزون")}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5 rtl:text-right">{now}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className={cn("gap-1.5 py-1 px-2.5 text-xs", toneBadge["danger"])}>
            <AlertOctagon className="size-3" />
            {t("7 urgent", "7 عاجل")}
          </Badge>
          <Badge variant="outline" className={cn("gap-1.5 py-1 px-2.5 text-xs", toneBadge["warning"])}>
            <Hourglass className="size-3" />
            {t("23 pending", "23 معلق")}
          </Badge>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 1 — Goods Receiving
      ══════════════════════════════════════════════════════════════════════ */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
              <PackageCheck className="size-4" />
            </div>
            <div>
              <CardTitle className="text-sm sm:text-base">{t("Goods Receiving", "استلام البضاعة")}</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {t("Supplier receipts, invoice upload, WAC & finance push", "استلام الموردين، رفع الفاتورة، WAC والدفع المالي")}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Tabs value={grTab} onValueChange={setGrTab} dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
              <div className="flex-1 min-w-0">
                <ResponsiveTabsList
                  value={grTab}
                  onValueChange={setGrTab}
                  size="sm"
                  tabs={[
                    { value: "new-receipt",    label: t("New Supplier Receipt", "استلام مورد جديد") },
                    { value: "receipt-lines",  label: t("Receipt Lines",        "أسطر الاستلام"),    count: 11 },
                    { value: "invoice-upload", label: t("Invoice Upload",       "رفع الفاتورة"),     count: 2 },
                    { value: "wac",            label: t("WAC Update",           "تحديث WAC"),        count: 4 },
                    { value: "finance-push",   label: t("Finance Push",         "الدفع المالي"),     count: 1 },
                  ]}
                />
              </div>
              <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
                <a href="/dashboard/inventory/new-goods-receipt">
                  <Plus className="size-3.5" />
                  <span className="hidden sm:inline">{t("New Receipt", "استلام جديد")}</span>
                </a>
              </Button>
            </div>

            <TabsContent value="new-receipt" className="mt-0">
              <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
                <EmptyTab label={t("Start a new supplier receipt from here.", "ابدأ استلام مورد جديد من هنا.")} />
                <Button asChild size="sm" className="gap-1.5">
                  <a href="/dashboard/inventory/new-goods-receipt">
                    <Plus className="size-3.5" />
                    {t("Open New Goods Receipt", "فتح استلام بضاعة جديد")}
                  </a>
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="receipt-lines" className="mt-0">
              {[
                { ref: "GRN-7821", supplier: t("Al-Noor Trading",  "النور التجارية"),       lines: 18, status: "partial"  as const, age: "5 h"   },
                { ref: "GRN-7820", supplier: t("Gulf Supply Co.",   "شركة الخليج"),           lines: 24, status: "open"     as const, age: "1 d"   },
                { ref: "GRN-7819", supplier: t("Spice Route Co.",   "طريق التوابل"),          lines: 9,  status: "open"     as const, age: "2 d"   },
                { ref: "GRN-7818", supplier: t("Fresh Farms Ltd.",  "مزارع الطازج"),          lines: 6,  status: "complete" as const, age: "3 d"   },
                { ref: "GRN-7817", supplier: t("Royal Dairy Co.",   "الملكية للألبان"),       lines: 12, status: "partial"  as const, age: "3 d"   },
              ].map((r) => (
                <ItemRow
                  key={r.ref}
                  icon={PackageOpen}
                  label={r.supplier}
                  meta={`${r.ref} · ${r.lines} ${t("lines", "lines")}`}
                  tone={r.status === "partial" ? "warning" : r.status === "complete" ? "success" : "default"}
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs text-muted-foreground">{r.age}</span>
                      <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", {
                        [toneBadge.warning]: r.status === "partial",
                        [toneBadge.success]: r.status === "complete",
                        [toneBadge.default]: r.status === "open",
                      })}>
                        {r.status === "partial" ? t("Partial", "جزئي") : r.status === "complete" ? t("Complete", "مكتمل") : t("Open", "مفتوح")}
                      </Badge>
                      <ChevronRight className="size-4 text-muted-foreground/40 rtl:hidden" />
                      <ChevronLeft  className="size-4 text-muted-foreground/40 ltr:hidden" />
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="invoice-upload" className="mt-0">
              {[
                { ref: "GRN-7820", supplier: t("Gulf Supply Co.", "شركة الخليج"),   missing: true  },
                { ref: "GRN-7819", supplier: t("Spice Route Co.", "طريق التوابل"),  missing: true  },
                { ref: "GRN-7818", supplier: t("Fresh Farms Ltd.","مزارع الطازج"), missing: false },
              ].map((r) => (
                <ItemRow
                  key={r.ref}
                  icon={Upload}
                  label={r.supplier}
                  meta={r.ref}
                  tone={r.missing ? "danger" : "success"}
                  right={
                    r.missing
                      ? <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5 border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-500/10">
                          <Upload className="size-3" /> {t("Upload", "رفع")}
                        </Button>
                      : <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.success)}>{t("Uploaded", "مرفوع")}</Badge>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="wac" className="mt-0">
              {[
                { sku: t("Saffron · 10g",       "زعفران · 10g"),    old: "SAR 24.00", current: "SAR 28.40", delta: "+18.4%" },
                { sku: t("Pistachios · 1kg",    "فستق · 1kg"),      old: "SAR 68.00", current: "SAR 75.60", delta: "+11.2%" },
                { sku: t("Vanilla Pods · 50g",  "فانيلا · 50g"),   old: "SAR 42.00", current: "SAR 46.10", delta: "+9.8%"  },
                { sku: t("Heavy Cream · 1L",    "كريمة · 1L"),     old: "SAR 12.50", current: "SAR 13.20", delta: "+5.6%"  },
              ].map((r) => (
                <ItemRow
                  key={r.sku}
                  icon={TrendingUp}
                  label={r.sku}
                  meta={`${t("Previous WAC", "WAC السابق")}: ${r.old} → ${r.current}`}
                  tone="warning"
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-semibold text-yellow-700 dark:text-yellow-400">{r.delta}</span>
                      <Button size="sm" variant="outline" className="h-7 text-xs">{t("Review", "مراجعة")}</Button>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="finance-push" className="mt-0">
              {[
                { ref: "INV-9914", party: t("Al-Noor Trading", "النور التجارية"),  amt: "SAR 42,180", status: "pushed"  as const },
                { ref: "INV-9913", party: t("Gulf Supply Co.", "شركة الخليج"),     amt: "SAR 18,640", status: "failed"  as const },
                { ref: "INV-9912", party: t("Spice Route Co.", "طريق التوابل"),    amt: "SAR 6,420",  status: "pending" as const },
                { ref: "INV-9911", party: t("Fresh Farms Ltd.","مزارع الطازج"),   amt: "SAR 9,100",  status: "pending" as const },
              ].map((r) => (
                <ItemRow
                  key={r.ref}
                  icon={DollarSign}
                  label={r.party}
                  meta={`${r.ref} · ${r.amt}`}
                  tone={r.status === "pushed" ? "success" : r.status === "failed" ? "danger" : "warning"}
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", {
                        [toneBadge.success]: r.status === "pushed",
                        [toneBadge.danger]:  r.status === "failed",
                        [toneBadge.warning]: r.status === "pending",
                      })}>
                        {r.status === "pushed" ? t("Pushed","تم") : r.status === "failed" ? t("Failed","فشل") : t("Pending","معلق")}
                      </Badge>
                      {r.status === "failed" && (
                        <Button size="sm" variant="outline" className="h-7 text-xs border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-500/10">
                          {t("Retry", "إعادة")}
                        </Button>
                      )}
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 2 — Kitchen Dispatch Queue
      ══════════════════════════════════════════════════════════════════════ */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
              <Utensils className="size-4" />
            </div>
            <div>
              <CardTitle className="text-sm sm:text-base">{t("Kitchen Dispatch Queue", "قائمة صرف المطبخ")}</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {t("Approved requests, partial fulfillments & physical dispatch", "الطلبات المعتمدة، التنفيذ الجزئي والصرف الفعلي")}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Tabs value={kdTab} onValueChange={setKdTab} dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
              <div className="flex-1 min-w-0">
                <ResponsiveTabsList
                  value={kdTab}
                  onValueChange={setKdTab}
                  size="sm"
                  tabs={[
                    { value: "approved-requests",    label: t("Approved Requests",         "الطلبات المعتمدة"), count: 14 },
                    { value: "partial-fulfillments", label: t("Partial Fulfillments",      "تنفيذ جزئي"),       count: 5 },
                    { value: "pending-dispatch",     label: t("Pending Physical Dispatch", "صرف فعلي معلق"),   count: 4 },
                    { value: "delivery-ledger",      label: t("DeliveryLedger Balance",    "دفتر التسليم"),     count: 3 },
                  ]}
                />
              </div>
              <Button asChild variant="outline" size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
                <a href="/dashboard/inventory/kitchen-dispatch-queue">
                  <Truck className="size-3.5" />
                  <span className="hidden sm:inline">{t("Open Queue", "فتح القائمة")}</span>
                </a>
              </Button>
            </div>

            <TabsContent value="approved-requests" className="mt-0">
              {[
                { ref: "KR-2034", station: t("Pastry Station",   "قسم المعجنات"),    lines: 12, age: "18 m",   aged: false },
                { ref: "KR-2033", station: t("Hot Kitchen",      "المطبخ الساخن"),    lines: 8,  age: "1 h 4 m",aged: false },
                { ref: "KR-2031", station: t("Cold Kitchen",     "المطبخ البارد"),    lines: 7,  age: "44 m",   aged: false },
                { ref: "KR-2029", station: t("Bakery",           "المخبز"),           lines: 15, age: "26 h",   aged: true  },
                { ref: "KR-2028", station: t("Grill Station",    "قسم الشواء"),       lines: 5,  age: "31 h",   aged: true  },
              ].map((r) => (
                <ItemRow key={r.ref} icon={CheckCircle2}
                  label={r.station} meta={`${r.ref} · ${r.lines} ${t("lines", "lines")}`}
                  tone={r.aged ? "danger" : "success"}
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={cn("font-mono text-xs", r.aged ? "text-red-700 dark:text-red-400 font-semibold" : "text-muted-foreground")}>
                        <Clock className="size-3 inline me-1" />{r.age}
                      </span>
                      <Button variant="outline" size="sm" className="h-7 text-xs">{t("Dispatch", "صرف")}</Button>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="partial-fulfillments" className="mt-0">
              {[
                { ref: "KR-2027", station: t("Pastry Station", "قسم المعجنات"), issued: 8,  total: 12, missing: t("Cream Cheese, Vanilla", "كريم تشيز، فانيلا") },
                { ref: "KR-2025", station: t("Cold Kitchen",   "المطبخ البارد"),  issued: 5,  total: 9,  missing: t("Mozzarella", "موزاريلا") },
                { ref: "KR-2022", station: t("Bakery",         "المخبز"),         issued: 10, total: 15, missing: t("Flour Type 55", "دقيق نوع 55") },
                { ref: "KR-2021", station: t("Hot Kitchen",    "المطبخ الساخن"),   issued: 3,  total: 8,  missing: t("Olive Oil, Saffron", "زيت زيتون، زعفران") },
                { ref: "KR-2020", station: t("Grill Station",  "قسم الشواء"),     issued: 4,  total: 5,  missing: t("Marinade Mix", "خلطة التتبيل") },
              ].map((r) => (
                <ItemRow key={r.ref} icon={CircleDashed}
                  label={r.station}
                  meta={`${r.ref} · ${t("Missing", "ناقص")}: ${r.missing}`}
                  tone="info"
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs text-muted-foreground">{r.issued}/{r.total}</span>
                      <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.info)}>
                        {t("Partial", "جزئي")}
                      </Badge>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="pending-dispatch" className="mt-0">
              {[
                { ref: "KR-2030", station: t("Pastry Station", "قسم المعجنات"), lines: 12, approved: "2 h ago",  approvedAr: "قبل 2 h" },
                { ref: "KR-2026", station: t("Bakery",         "المخبز"),        lines: 8,  approved: "4 h ago",  approvedAr: "قبل 4 h" },
                { ref: "KR-2024", station: t("Cold Kitchen",   "المطبخ البارد"),  lines: 6,  approved: "6 h ago",  approvedAr: "قبل 6 h" },
                { ref: "KR-2023", station: t("Hot Kitchen",    "المطبخ الساخن"),  lines: 5,  approved: "8 h ago",  approvedAr: "قبل 8 h" },
              ].map((r) => (
                <ItemRow key={r.ref} icon={Truck}
                  label={r.station}
                  meta={`${r.ref} · ${t("Approved", "معتمد")} ${isRtl ? r.approvedAr : r.approved}`}
                  tone="danger"
                  right={
                    <Button variant="outline" size="sm" className="h-7 text-xs">{t("Record Dispatch", "تسجيل الصرف")}</Button>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="delivery-ledger" className="mt-0">
              {[
                { ref: "DL-2204", station: t("Pastry Station", "قسم المعجنات"), balance: t("Open — 3 entries pending", "مفتوح — 3 entries معلقة"),  tone: "warning" as Tone },
                { ref: "DL-2203", station: t("Cold Kitchen",   "المطبخ البارد"),  balance: t("Settled",                 "مُسوَّى"),               tone: "success" as Tone },
                { ref: "DL-2202", station: t("Hot Kitchen",    "المطبخ الساخن"),  balance: t("Open — 1 entry pending",  "مفتوح — قيد واحد معلق"), tone: "warning" as Tone },
              ].map((r) => (
                <ItemRow key={r.ref} icon={BookOpen}
                  label={r.station} meta={`${r.ref} · ${r.balance}`}
                  tone={r.tone}
                  right={
                    <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5 shrink-0", toneBadge[r.tone])}>
                      {r.tone === "warning" ? t("Open", "مفتوح") : t("Settled", "مُسوَّى")}
                    </Badge>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 3 — Branch Distribution
      ══════════════════════════════════════════════════════════════════════ */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["info"])}>
              <Building2 className="size-4" />
            </div>
            <div>
              <CardTitle className="text-sm sm:text-base">{t("Branch Direct Distribution", "التوزيع المباشر للفروع")}</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {t("GM-approved branch lines, dispatch qty & confirmation status", "خطوط فروع معتمدة من المدير العام، كمية الصرف وحالة التأكيد")}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Tabs value={bdTab} onValueChange={setBdTab} dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
              <div className="flex-1 min-w-0">
                <ResponsiveTabsList
                  value={bdTab}
                  onValueChange={setBdTab}
                  size="sm"
                  tabs={[
                    { value: "gm-approved",  label: t("GM-Approved Lines",  "خطوط معتمدة"),  count: 5 },
                    { value: "dispatch-qty", label: t("Dispatch Quantity",   "كمية الصرف") },
                    { value: "confirmation", label: t("Branch Confirmation", "تأكيد الفرع"),  count: 2 },
                  ]}
                />
              </div>
              <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
                <a href="/dashboard/inventory/branch-direct-distribution-queue">
                  <Truck className="size-3.5" />
                  <span className="hidden sm:inline">{t("Record Dispatch", "تسجيل صرف")}</span>
                </a>
              </Button>
            </div>

            <TabsContent value="gm-approved" className="mt-0">
              {[
                { ref: "BR-1817", branch: t("Jeddah Corniche",   "كورنيش جدة"),    lines: 24, approved: t("Today 09:15", "اليوم 9:15") },
                { ref: "BR-1816", branch: t("Riyadh Olaya",      "الرياض العليا"), lines: 18, approved: t("Today 08:00", "اليوم 8:00") },
                { ref: "BR-1815", branch: t("Dammam Centre",     "مركز الدمام"),   lines: 9,  approved: t("Yesterday",   "أمس") },
                { ref: "BR-1814", branch: t("Khobar Mall",       "خبر مول"),       lines: 14, approved: t("Yesterday",   "أمس") },
                { ref: "BR-1813", branch: t("Makkah Branch",     "فرع مكة"),       lines: 7,  approved: t("2 days ago",  "قبل 2 days") },
              ].map((r) => (
                <ItemRow key={r.ref} icon={Building2}
                  label={r.branch} meta={`${r.ref} · ${r.lines} ${t("lines", "lines")} · ${t("Approved", "معتمد")}: ${r.approved}`}
                  tone="info"
                  right={
                    <Button variant="outline" size="sm" className="h-7 text-xs shrink-0">{t("Dispatch", "صرف")}</Button>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="dispatch-qty" className="mt-0">
              {[
                { ref: "BR-1812", branch: t("Jeddah Corniche", "كورنيش جدة"),    approved: "240 kg", dispatched: "240 kg", variance: "0",     tone: "success" as Tone },
                { ref: "BR-1811", branch: t("Riyadh Olaya",    "الرياض العليا"), approved: "180 kg", dispatched: "165 kg", variance: "-15 kg", tone: "warning" as Tone },
                { ref: "BR-1810", branch: t("Dammam Centre",   "مركز الدمام"),   approved: "90 kg",  dispatched: "90 kg",  variance: "0",     tone: "success" as Tone },
              ].map((r) => (
                <ItemRow key={r.ref} icon={Boxes}
                  label={r.branch} meta={`${r.ref} · ${t("Approved", "معتمد")}: ${r.approved}`}
                  tone={r.tone}
                  right={
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="font-mono text-xs font-semibold text-foreground">{r.dispatched}</p>
                        <p className={cn("font-mono text-[11px]", r.variance !== "0" ? "text-yellow-700 dark:text-yellow-400" : "text-green-700 dark:text-green-400")}>
                          {r.variance === "0" ? t("No variance","لا انحراف") : r.variance}
                        </p>
                      </div>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="confirmation" className="mt-0">
              {[
                { ref: "BR-1812", branch: t("Jeddah Corniche", "كورنيش جدة"),    confirmed: true,  note: "" },
                { ref: "BR-1811", branch: t("Riyadh Olaya",    "الرياض العليا"), confirmed: false, note: t("Not confirmed after 18 h", "لم يتأكد بعد 18 h") },
                { ref: "BR-1810", branch: t("Dammam Centre",   "مركز الدمام"),   confirmed: true,  note: "" },
                { ref: "BR-1809", branch: t("Khobar Mall",     "خبر مول"),       confirmed: false, note: t("Qty discrepancy reported", "انحراف كمية مُبلَّغ عنه") },
              ].map((r) => (
                <ItemRow key={r.ref} icon={r.confirmed ? CheckCircle2 : XCircle}
                  label={r.branch} meta={r.note || `${r.ref}`}
                  tone={r.confirmed ? "success" : "danger"}
                  right={
                    <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5 shrink-0", r.confirmed ? toneBadge.success : toneBadge.danger)}>
                      {r.confirmed ? t("Confirmed", "مؤكد") : t("Unconfirmed", "غير مؤكد")}
                    </Badge>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 4 — Employee Consumption
      ══════════════════════════════════════════════════════════════════════ */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["info"])}>
              <UserMinus className="size-4" />
            </div>
            <div>
              <CardTitle className="text-sm sm:text-base">{t("Employee Consumption", "استهلاك الموظفين")}</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {t("Daily consumption records by SKU quantity in grams", "سجلات الاستهلاك اليومي بالكمية بالجرام")}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Tabs value={ecTab} onValueChange={setEcTab} dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
              <div className="flex-1 min-w-0">
                <ResponsiveTabsList
                  value={ecTab}
                  onValueChange={setEcTab}
                  size="sm"
                  tabs={[
                    { value: "todays-records",  label: t("Today's Records",       "سجلات اليوم"),      count: 12 },
                    { value: "pending-gm",      label: t("Pending GM Approval",   "بانتظار المدير"),   count: 6 },
                    { value: "approved-today",  label: t("Approved Today",        "معتمد اليوم"),      count: 8 },
                    { value: "total-grams",     label: t("Total Grams Today",     "إجمالي الجرام") },
                  ]}
                />
              </div>
              <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
                <a href="/dashboard/inventory/employee-consumption-record">
                  <Plus className="size-3.5" />
                  <span className="hidden sm:inline">{t("Record Consumption", "تسجيل استهلاك")}</span>
                </a>
              </Button>
            </div>

            <TabsContent value="todays-records" className="mt-0">
              <Table dir={isRtl ? "rtl" : "ltr"}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Employee", "الموظف")}</TableHead>
                    <TableHead>{t("Item", "الصنف")}</TableHead>
                    <TableHead className="text-end">{t("Grams", "الجرام")}</TableHead>
                    <TableHead className="text-end">{t("Status", "الحالة")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { emp: t("Ahmed Al-Rashidi",  "أحمد الراشدي"),  sku: t("Cream 35% · 200g",  "كريمة 35% · 200g"), grams: "200 g", status: "approved"  as const },
                    { emp: t("Sara Al-Dossari",   "سارة الدوسري"),  sku: t("Butter · 100g",     "زبدة · 100g"),      grams: "100 g", status: "pending"   as const },
                    { emp: t("Khalid Mansour",    "خالد منصور"),    sku: t("Mozzarella · 150g", "موزاريلا · 150g"),  grams: "150 g", status: "approved"  as const },
                    { emp: t("Nora Al-Qahtani",   "نورة القحطاني"), sku: t("Cream Cheese · 80g","كريم تشيز · 80g"),  grams: "80 g",  status: "rejected"  as const },
                    { emp: t("Omar Al-Harbi",     "عمر الحربي"),    sku: t("Olive Oil · 50g",   "زيت زيتون · 50g"),  grams: "50 g",  status: "pending"   as const },
                  ].map((r) => (
                    <TableRow key={r.emp + r.sku}>
                      <TableCell className="font-medium text-sm">{r.emp}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{r.sku}</TableCell>
                      <TableCell className="text-end font-mono text-xs font-semibold">{r.grams}</TableCell>
                      <TableCell className="text-end">
                        <Badge variant="outline" className={cn("text-[10px] h-5 px-1.5", {
                          [toneBadge.success]: r.status === "approved",
                          [toneBadge.warning]: r.status === "pending",
                          [toneBadge.danger]:  r.status === "rejected",
                        })}>
                          {r.status === "approved" ? t("Approved","معتمد") : r.status === "rejected" ? t("Rejected","مرفوض") : t("Pending","معلق")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="pending-gm" className="mt-0">
              <Table dir={isRtl ? "rtl" : "ltr"}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Employee", "الموظف")}</TableHead>
                    <TableHead>{t("Item", "الصنف")}</TableHead>
                    <TableHead className="text-end">{t("Grams", "الجرام")}</TableHead>
                    <TableHead className="text-end">{t("Submitted", "أُرسل")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { emp: t("Sara Al-Dossari",  "سارة الدوسري"),  sku: t("Butter · 100g",       "زبدة · 100g"),      grams: "100 g", submitted: "2 h ago" },
                    { emp: t("Omar Al-Harbi",    "عمر الحربي"),    sku: t("Olive Oil · 50g",     "زيت زيتون · 50g"),  grams: "50 g",  submitted: "3 h ago" },
                    { emp: t("Layla Al-Shehri",  "ليلى الشهري"),   sku: t("Saffron · 2g",        "زعفران · 2g"),      grams: "2 g",   submitted: "3 h ago" },
                    { emp: t("Faisal Al-Otaibi", "فيصل العتيبي"),  sku: t("Vanilla Extract · 5g","فانيلا · 5g"),      grams: "5 g",   submitted: "5 h ago" },
                    { emp: t("Rana Al-Zahrani",  "رنا الزهراني"),  sku: t("Cream 35% · 250g",    "كريمة 35% · 250g"), grams: "250 g", submitted: "6 h ago" },
                    { emp: t("Turki Al-Ghamdi",  "تركي الغامدي"),  sku: t("Cheddar · 120g",      "شيدر · 120g"),      grams: "120 g", submitted: "7 h ago" },
                  ].map((r) => (
                    <TableRow key={r.emp + r.sku}>
                      <TableCell className="font-medium text-sm">{r.emp}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{r.sku}</TableCell>
                      <TableCell className="text-end font-mono text-xs font-semibold text-yellow-700 dark:text-yellow-400">{r.grams}</TableCell>
                      <TableCell className="text-end text-xs text-muted-foreground">{r.submitted}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="approved-today" className="mt-0">
              <Table dir={isRtl ? "rtl" : "ltr"}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Employee", "الموظف")}</TableHead>
                    <TableHead>{t("Item", "الصنف")}</TableHead>
                    <TableHead className="text-end">{t("Grams", "الجرام")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { emp: t("Ahmed Al-Rashidi", "أحمد الراشدي"),  sku: t("Cream 35% · 200g",  "كريمة 35% · 200g"), grams: "200 g" },
                    { emp: t("Khalid Mansour",   "خالد منصور"),    sku: t("Mozzarella · 150g", "موزاريلا · 150g"),  grams: "150 g" },
                    { emp: t("Hind Al-Mutairi",  "هند المطيري"),   sku: t("Butter · 80g",      "زبدة · 80g"),       grams: "80 g"  },
                    { emp: t("Badr Al-Anazi",    "بدر العنزي"),    sku: t("Olive Oil · 30g",   "زيت زيتون · 30g"),  grams: "30 g"  },
                    { emp: t("Reem Al-Harbi",    "ريم الحربي"),    sku: t("Cream Cheese · 60g","كريم تشيز · 60g"),  grams: "60 g"  },
                  ].map((r) => (
                    <TableRow key={r.emp + r.sku}>
                      <TableCell className="font-medium text-sm">{r.emp}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{r.sku}</TableCell>
                      <TableCell className="text-end font-mono text-xs font-semibold text-green-700 dark:text-green-400">{r.grams}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="total-grams" className="mt-0">
              <div className="p-3 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { label: t("Total today",       "إجمالي اليوم"),       value: "4,820 g", tone: "default" as Tone },
                  { label: t("Approved",          "معتمد"),             value: "3,640 g", tone: "success" as Tone },
                  { label: t("Pending GM",        "بانتظار المدير"),    value: "927 g",   tone: "warning" as Tone },
                  { label: t("Rejected",          "مرفوض"),             value: "253 g",   tone: "danger"  as Tone },
                ].map((s) => (
                  <div key={s.label} className={cn("rounded-xl p-3 sm:p-4 border", {
                    "bg-muted/40 border-border":              s.tone === "default",
                    "bg-green-500/10 border-green-500/20":s.tone === "success",
                    "bg-yellow-500/10  border-yellow-500/20":   s.tone === "warning",
                    "bg-red-500/10    border-red-500/20":     s.tone === "danger",
                  })}>
                    <p className={cn("text-[11px] font-medium rtl:text-right", {
                      "text-muted-foreground":                    s.tone === "default",
                      "text-green-700 dark:text-green-400":   s.tone === "success",
                      "text-yellow-700   dark:text-yellow-400":     s.tone === "warning",
                      "text-red-700     dark:text-red-400":       s.tone === "danger",
                    })}>{s.label}</p>
                    <p className={cn("text-base sm:text-xl font-bold font-mono tabular-nums mt-1 rtl:text-right", {
                      "text-foreground":                          s.tone === "default",
                      "text-green-700 dark:text-green-400":  s.tone === "success",
                      "text-yellow-700   dark:text-yellow-400":    s.tone === "warning",
                      "text-red-700     dark:text-red-400":      s.tone === "danger",
                    })}>{s.value}</p>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 5 — Inventory Adjustments
      ══════════════════════════════════════════════════════════════════════ */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
              <SlidersHorizontal className="size-4" />
            </div>
            <div>
              <CardTitle className="text-sm sm:text-base">{t("Inventory Adjustments", "تسويات المخزون")}</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                {t("Spoilage, count variance, expiry write-offs & other adjustments", "تلف، انحراف جرد، شطب الصلاحية، وتسويات أخرى")}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Tabs value={iaTab} onValueChange={setIaTab} dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex items-center gap-2 px-2 sm:px-2.5 lg:px-3 py-2 sm:py-3 lg:py-4">
              <div className="flex-1 min-w-0">
                <ResponsiveTabsList
                  value={iaTab}
                  onValueChange={setIaTab}
                  size="sm"
                  tabs={[
                    { value: "pending",        label: t("Pending Approvals",    "بانتظار الموافقة"),   count: 9 },
                    { value: "approved-week",  label: t("Approved This Week",   "معتمد هذا الأسبوع"),  count: 14 },
                    { value: "rejected-week",  label: t("Rejected This Week",   "مرفوض هذا الأسبوع"),  count: 2 },
                  ]}
                />
              </div>
              <Button asChild size="sm" className="size-8 sm:h-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 sm:text-xs shrink-0">
                <a href="/dashboard/inventory/inventory-adjustment">
                  <Plus className="size-3.5" />
                  <span className="hidden sm:inline">{t("Create Adjustment", "إنشاء تسوية")}</span>
                </a>
              </Button>
            </div>

            <TabsContent value="pending" className="mt-0">
              <Table dir={isRtl ? "rtl" : "ltr"}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Ref", "المرجع")}</TableHead>
                    <TableHead>{t("Type", "النوع")}</TableHead>
                    <TableHead>{t("Description", "الوصف")}</TableHead>
                    <TableHead className="text-end">{t("Qty", "الكمية")}</TableHead>
                    <TableHead className="text-end">{t("Status", "الحالة")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { ref: "ADJ-0118", type: t("Count Variance",  "انحراف جرد"),   sku: t("Cold storage cycle count",    "جرد الثلاجة"),          qty: "-42 units", tone: "warning" as Tone },
                    { ref: "ADJ-0117", type: t("Spoilage",        "تلف"),          sku: t("Cream Cheese 2kg × 4",        "كريم تشيز 2kg × 4"),   qty: "-4 units",  tone: "warning" as Tone },
                    { ref: "ADJ-0116", type: t("Expiry Write-off","شطب صلاحية"),  sku: t("Heavy Cream batch B-3398",    "كريمة دفعة B-3398"),     qty: "-8 units",  tone: "danger"  as Tone },
                    { ref: "ADJ-0115", type: t("Spoilage",        "تلف"),          sku: t("Mozzarella 5kg × 2",          "موزاريلا 5kg × 2"),    qty: "-2 units",  tone: "warning" as Tone },
                    { ref: "ADJ-0114", type: t("Other",           "أخرى"),         sku: t("Recount — dry storage",       "إعادة جرد المستودع"),    qty: "+6 units",  tone: "info"    as Tone },
                    { ref: "ADJ-0113", type: t("Expiry Write-off","شطب صلاحية"),  sku: t("Cream Cheese batch B-3318",   "كريم تشيز دفعة B-3318"), qty: "-12 units", tone: "danger"  as Tone },
                    { ref: "ADJ-0112", type: t("Count Variance",  "انحراف جرد"),   sku: t("Dry goods monthly count",     "جرد الجاف الشهري"),      qty: "-3 units",  tone: "warning" as Tone },
                    { ref: "ADJ-0111", type: t("Other",           "أخرى"),         sku: t("Transfer correction",         "تصحيح تحويل"),           qty: "+2 units",  tone: "info"    as Tone },
                    { ref: "ADJ-0110", type: t("Spoilage",        "تلف"),          sku: t("Butter 500g × 6",             "زبدة 500g × 6"),       qty: "-6 units",  tone: "warning" as Tone },
                  ].map((r) => (
                    <TableRow key={r.ref}>
                      <TableCell className="font-mono text-xs text-muted-foreground rtl:text-right">{r.ref}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.type}</TableCell>
                      <TableCell className="text-sm">{r.sku}</TableCell>
                      <TableCell className="text-end font-mono text-xs font-semibold">
                        <span className={cn(r.qty.startsWith("-") ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400")}>{r.qty}</span>
                      </TableCell>
                      <TableCell className="text-end">
                        <Badge variant="outline" className={cn("text-[10px] h-5 px-1.5", toneBadge.warning)}>{t("Pending","معلق")}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="approved-week" className="mt-0">
              <Table dir={isRtl ? "rtl" : "ltr"}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Ref", "المرجع")}</TableHead>
                    <TableHead>{t("Type", "النوع")}</TableHead>
                    <TableHead>{t("Description", "الوصف")}</TableHead>
                    <TableHead className="text-end">{t("Qty", "الكمية")}</TableHead>
                    <TableHead className="text-end">{t("Approved By", "اعتمده")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { ref: "ADJ-0109", type: t("Spoilage",       "تلف"),        sku: t("Vanilla Pods × 3",         "فانيلا × 3"),          qty: "-3 units", approvedBy: "GM" },
                    { ref: "ADJ-0108", type: t("Count Variance", "انحراف جرد"), sku: t("Cold storage Mon count",   "جرد الثلاجة الاثنين"), qty: "-8 units", approvedBy: "GM" },
                    { ref: "ADJ-0107", type: t("Expiry",         "صلاحية"),     sku: t("Heavy Cream batch B-3390", "كريمة B-3390"),         qty: "-4 units", approvedBy: "GM" },
                  ].map((r) => (
                    <TableRow key={r.ref}>
                      <TableCell className="font-mono text-xs text-muted-foreground rtl:text-right">{r.ref}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.type}</TableCell>
                      <TableCell className="text-sm">{r.sku}</TableCell>
                      <TableCell className="text-end font-mono text-xs font-semibold">
                        <span className={cn(r.qty.startsWith("-") ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400")}>{r.qty}</span>
                      </TableCell>
                      <TableCell className="text-end font-mono text-xs text-muted-foreground">{r.approvedBy}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="rejected-week" className="mt-0">
              <Table dir={isRtl ? "rtl" : "ltr"}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Ref", "المرجع")}</TableHead>
                    <TableHead>{t("Type", "النوع")}</TableHead>
                    <TableHead>{t("Description", "الوصف")}</TableHead>
                    <TableHead className="text-end">{t("Qty", "الكمية")}</TableHead>
                    <TableHead>{t("Reason", "السبب")}</TableHead>
                    <TableHead className="text-end">{t("Action", "إجراء")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { ref: "ADJ-0106", type: t("Spoilage",       "تلف"),        sku: t("Cream Cheese × 10", "كريم تشيز × 10"), qty: "-10 units", reason: t("Insufficient documentation","توثيق غير كافٍ") },
                    { ref: "ADJ-0105", type: t("Count Variance", "انحراف جرد"), sku: t("Dry goods",         "منتجات جافة"),     qty: "-5 units",  reason: t("Recount required",        "يستلزم إعادة جرد") },
                  ].map((r) => (
                    <TableRow key={r.ref}>
                      <TableCell className="font-mono text-xs text-muted-foreground rtl:text-right">{r.ref}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.type}</TableCell>
                      <TableCell className="text-sm">{r.sku}</TableCell>
                      <TableCell className="text-end font-mono text-xs font-semibold text-red-700 dark:text-red-400">{r.qty}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.reason}</TableCell>
                      <TableCell className="text-end">
                        <Button size="sm" variant="outline" className="h-7 text-xs">{t("Resubmit","إعادة إرسال")}</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 6 — Alerts & Monitoring (cards)
      ══════════════════════════════════════════════════════════════════════ */}
      <div>
        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["danger"])}>
            <BadgeAlert className="size-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground rtl:text-right">{t("Alerts & Monitoring", "التنبيهات والمراقبة")}</h2>
            <p className="text-xs text-muted-foreground rtl:text-right">{t("Live inventory risk across all categories", "مخاطر المخزون الحية عبر جميع الفئات")}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 [&>*:last-child:nth-child(odd)]:lg:col-span-2 gap-3 sm:gap-4">

          {/* Low Stock */}
          <AlertCard icon={AlertTriangle} title={t("Low Stock","مخزون منخفض")} count={18} tone="warning"
            actionLabel={t("View all low-stock items","عرض جميع الأصناف المنخفضة")}
            actionHref="/dashboard/inventory/alerts-monitoring?category=LOW_STOCK">
            {[
              { name: t("Flour Type 55 · 25kg","دقيق 55 · 25kg"),    val: "8",  reorder: "20" },
              { name: t("Olive Oil EV · 5L",   "زيت زيتون · 5L"),  val: "3",  reorder: "10" },
              { name: t("Cheddar · 1kg",        "شيدر · 1kg"),        val: "5",  reorder: "15" },
              { name: t("Butter · 500g",        "زبدة · 500g"),       val: "7",  reorder: "20" },
              { name: t("Yeast · 500g",         "خميرة · 500g"),      val: "4",  reorder: "10" },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <span className="text-xs text-foreground truncate">{item.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-semibold text-yellow-700 dark:text-yellow-400">{item.val} units</span>
                </div>
              </div>
            ))}
          </AlertCard>

          {/* Expiry Alerts */}
          <AlertCard icon={Calendar} title={t("Expiry Alerts","تنبيهات الصلاحية")} count={7} tone="danger"
            actionLabel={t("Review expiry queue","مراجعة قائمة الصلاحية")}
            actionHref="/dashboard/inventory/alerts-monitoring?category=NEAR_EXPIRY">
            {[
              { name: t("Cream Cheese · B-3318","كريم تشيز · B-3318"), val: t("Expired","منتهية"),   tone: "danger"  as Tone, units: "12" },
              { name: t("Mozzarella · B-3402",  "موزاريلا · B-3402"),   val: t("6 days", "6 days"),  tone: "warning" as Tone, units: "24" },
              { name: t("Heavy Cream · B-3398", "كريمة · B-3398"),      val: t("12 days","12 days"),  tone: "warning" as Tone, units: "8"  },
              { name: t("Butter · B-3405",      "زبدة · B-3405"),       val: t("18 days","18 days"),  tone: "warning" as Tone, units: "16" },
              { name: t("Yogurt · B-3411",      "زبادي · B-3411"),      val: t("21 days","21 days"),  tone: "warning" as Tone, units: "30" },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <span className="text-xs text-foreground truncate">{item.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn("font-mono text-xs font-semibold", {
                    "text-red-700 dark:text-red-400":   item.tone === "danger",
                    "text-yellow-700 dark:text-yellow-400": item.tone === "warning",
                  })}>{item.val}</span>
                </div>
              </div>
            ))}
          </AlertCard>

          {/* WAC Price Spikes */}
          <AlertCard icon={TrendingUp} title={t("WAC Price Spikes","ارتفاع أسعار WAC")} count={4} tone="warning"
            actionLabel={t("Review WAC variances","مراجعة انحرافات WAC")}
            actionHref="/dashboard/inventory/alerts-monitoring?category=WAC_SPIKE">
            {[
              { name: t("Saffron · 10g",      "زعفران · 10g"),    delta: "+18.4%", old: "SAR 24.00" },
              { name: t("Pistachios · 1kg",   "فستق · 1kg"),      delta: "+11.2%", old: "SAR 68.00" },
              { name: t("Vanilla Pods · 50g", "فانيلا · 50g"),    delta: "+9.8%",  old: "SAR 42.00" },
              { name: t("Saffron Strands",    "زعفران خيوط"),        delta: "+7.3%",  old: "SAR 85.00" },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="min-w-0">
                  <p className="text-xs text-foreground truncate rtl:text-right">{item.name}</p>
                  <p className="text-[11px] text-muted-foreground font-mono rtl:text-right">{t("Prev","السابق")}: {item.old}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-yellow-600 dark:text-yellow-400 shrink-0">{item.delta}</span>
              </div>
            ))}
          </AlertCard>

          {/* Delivery Exceptions >48h */}
          <AlertCard icon={FileWarning} title={t("Delivery >48 h","توصيل >48 h")} count={2} tone="danger"
            actionLabel={t("Review all exceptions","مراجعة الاستثناءات")}
            actionHref="/dashboard/inventory/alerts-monitoring?category=DELIVERY_PARTIAL_48H">
            {[
              { ref: "EX-0442", party: t("Gulf Supply Co.","شركة الخليج"),  age: "62 h", lines: "3", note: t("Qty variance","انحراف كمية") },
              { ref: "EX-0440", party: t("Spice Route Co.","طريق التوابل"), age: "51 h", lines: "2", note: t("Short delivery","توصيل ناقص") },
            ].map((item) => (
              <div key={item.ref} className="px-3 sm:px-5 py-2.5 sm:py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-foreground">{item.ref}</span>
                  <span className="font-mono text-xs font-semibold text-red-700 dark:text-red-400">{item.age}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 rtl:text-right">{item.party}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 rtl:text-right">{item.note} · {item.lines} {t("lines","lines")}</p>
              </div>
            ))}
          </AlertCard>

          {/* Finance Push Failures */}
          <AlertCard icon={AlertCircle} title={t("Finance Push Failures","فشل الدفع المالي")} count={1} tone="danger"
            actionLabel={t("Retry failed push","إعادة الإرسال الفاشل")}
            actionHref="/dashboard/inventory/alerts-monitoring?category=FINANCE_PUSH_FAILURE">
            <div className="px-3 sm:px-5 py-3 sm:py-4">
              <div className="rounded-xl border border-red-500/30 bg-red-500/[0.06] p-3 sm:p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-red-700 dark:text-red-400">INV-9913</span>
                  <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.danger)}>
                    {t("Failed","فشل")}
                  </Badge>
                </div>
                <p className="text-xs text-foreground font-medium rtl:text-right">{t("Gulf Supply Co.","شركة الخليج للإمداد")}</p>
                <p className="font-mono text-sm font-bold text-foreground rtl:text-right">SAR 18,640</p>
                <p className="text-[11px] text-muted-foreground rtl:text-right">{t("Failed 3 times — Finance system timeout","فشل 3 مرات — انتهاء مهلة نظام المالية")}</p>
              </div>
            </div>
          </AlertCard>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 7 — Documents (cards)
      ══════════════════════════════════════════════════════════════════════ */}
      <div>
        <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["default"])}>
            <FileStack className="size-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground rtl:text-right">{t("Documents", "المستندات")}</h2>
            <p className="text-xs text-muted-foreground rtl:text-right">{t("PurchaseInvoices, TransferVouchers, StockMovements, DeliveryLedgers & FinancialPushLog", "فواتير الشراء، سندات التحويل، حركات المخزون، دفاتر التسليم وسجل الدفع")}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 [&>*:last-child:nth-child(odd)]:lg:col-span-2 gap-3 sm:gap-4">

          {/* Purchase Invoices */}
          <DocCard icon={ReceiptText} title={t("Purchase Invoices","فواتير الشراء")}
            description={t("Supplier invoices & finance status","فواتير الموردين وحالة المالية")}
            actionLabel={t("View all invoices","عرض جميع الفواتير")}>
            <div className="divide-y divide-border">
              {[
                { ref: "INV-9914", party: t("Al-Noor Trading","النور التجارية"),  amt: "SAR 42,180", status: "pushed"  as const },
                { ref: "INV-9913", party: t("Gulf Supply Co.","شركة الخليج"),     amt: "SAR 18,640", status: "failed"  as const },
                { ref: "INV-9912", party: t("Spice Route Co.","طريق التوابل"),    amt: "SAR 6,420",  status: "pending" as const },
                { ref: "INV-9911", party: t("Fresh Farms Ltd.","مزارع الطازج"),   amt: "SAR 9,100",  status: "pending" as const },
              ].map((d) => (
                <div key={d.ref} className="px-3 sm:px-4 lg:px-6 py-3 sm:py-3.5 hover:bg-muted/40 transition-colors cursor-pointer">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium tabular-nums text-foreground">{d.ref}</span>
                    <Badge variant="outline" className={cn("h-4 text-[10px] px-1.5 shrink-0", {
                      [toneBadge.success]: d.status === "pushed",
                      [toneBadge.danger]:  d.status === "failed",
                      [toneBadge.warning]: d.status === "pending",
                    })}>
                      {d.status === "pushed" ? t("Pushed","تم") : d.status === "failed" ? t("Failed","فشل") : t("Pending","معلق")}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate mt-0.5 rtl:text-right">{d.party}</p>
                  <p className="text-sm font-semibold font-mono tabular-nums text-foreground mt-4 rtl:text-right">{d.amt}</p>
                </div>
              ))}
            </div>
          </DocCard>

          {/* Transfer Vouchers */}
          <DocCard icon={Truck} title={t("Transfer Vouchers","سندات التحويل")}
            description={t("Branch stock transfer records","سجلات تحويل المخزون للفروع")}
            actionLabel={t("View all vouchers","عرض جميع السندات")}>
            <div className="divide-y divide-border">
              {[
                { ref: "TV-1817", branch: t("Jeddah Corniche","كورنيش جدة"),    lines: 24, status: "issued"  as const },
                { ref: "TV-1816", branch: t("Riyadh Olaya","الرياض العليا"),    lines: 18, status: "issued"  as const },
                { ref: "TV-1815", branch: t("Dammam Centre","مركز الدمام"),     lines: 9,  status: "pending" as const },
                { ref: "TV-1814", branch: t("Khobar Mall","خبر مول"),           lines: 14, status: "issued"  as const },
              ].map((d) => (
                <div key={d.ref} className="px-3 sm:px-4 lg:px-6 py-3 sm:py-3.5 hover:bg-muted/40 transition-colors cursor-pointer">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium tabular-nums text-foreground">{d.ref}</span>
                    <Badge variant="outline" className={cn("h-4 text-[10px] px-1.5 shrink-0", d.status === "issued" ? toneBadge.success : toneBadge.warning)}>
                      {d.status === "issued" ? t("Issued","صادر") : t("Pending","معلق")}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate mt-0.5 rtl:text-right">{d.branch}</p>
                  <p className="text-sm font-semibold font-mono tabular-nums text-foreground mt-4 rtl:text-right">
                    {d.lines} {t("lines","lines")}
                  </p>
                </div>
              ))}
            </div>
          </DocCard>

          {/* Stock Movements */}
          <DocCard icon={BarChart3} title={t("Stock Movements","حركات المخزون")}
            description={t("All in/out movements & adjustments","جميع حركات الدخول والخروج والتسويات")}
            actionLabel={t("View movement log","عرض سجل الحركات")}>
            {[
              { label: t("Today's movements",  "حركات اليوم"),       value: "24",  tone: "default" as Tone },
              { label: t("This week",          "هذا الأسبوع"),       value: "147", tone: "default" as Tone },
              { label: t("Receipts",           "استلامات"),          value: "18",  tone: "success" as Tone },
              { label: t("Dispatches",         "صرفيات"),            value: "89",  tone: "info"    as Tone },
              { label: t("Adjustments",        "تسويات"),            value: "9",   tone: "warning" as Tone },
              { label: t("Negative on-hand",   "رصيد سالب"),         value: "1",   tone: "danger"  as Tone },
            ].map((s) => (
              <div key={s.label} className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0">
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <span className={cn("font-mono text-xs font-semibold", {
                  "text-foreground":                         s.tone === "default",
                  "text-green-700 dark:text-green-400":  s.tone === "success",
                  "text-blue-700     dark:text-blue-400":      s.tone === "info",
                  "text-yellow-700   dark:text-yellow-400":    s.tone === "warning",
                  "text-red-700     dark:text-red-400":      s.tone === "danger",
                })}>{s.value}</span>
              </div>
            ))}
          </DocCard>

          {/* Delivery Ledgers */}
          <DocCard icon={BookOpen} title={t("Delivery Ledgers","دفاتر التسليم")}
            description={t("Kitchen & branch delivery balance","رصيد تسليم المطبخ والفروع")}
            actionLabel={t("View all ledgers","عرض جميع الدفاتر")}>
            {[
              { ref: "DL-2204", party: t("Pastry Station", "قسم المعجنات"),   open: true,  entries: 3 },
              { ref: "DL-2203", party: t("Cold Kitchen",   "المطبخ البارد"),   open: false, entries: 0 },
              { ref: "DL-2202", party: t("Hot Kitchen",    "المطبخ الساخن"),   open: true,  entries: 1 },
              { ref: "DL-2201", party: t("Bakery",         "المخبز"),           open: false, entries: 0 },
            ].map((d) => (
              <div key={d.ref} className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2.5 sm:py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-foreground rtl:text-right">{d.ref}</p>
                  <p className="text-[11px] text-muted-foreground truncate rtl:text-right">{d.party}</p>
                </div>
                <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5 shrink-0", d.open ? toneBadge.warning : toneBadge.success)}>
                  {d.open ? `${t("Open","مفتوح")} · ${d.entries}` : t("Settled","مُسوَّى")}
                </Badge>
              </div>
            ))}
          </DocCard>

          {/* Financial Push Log */}
          <DocCard icon={DollarSign} title={t("Financial Push Log","سجل الدفع المالي")}
            description={t("Finance system push history & failures","سجل الإرسال إلى المالية والأخطاء")}>
            {[
              { label: t("Pushed today",      "تم الإرسال اليوم"),    value: "3",  tone: "success" as Tone },
              { label: t("Pending push",      "بانتظار الإرسال"),     value: "3",  tone: "warning" as Tone },
              { label: t("Failed",            "فشل"),                 value: "1",  tone: "danger"  as Tone },
              { label: t("Total this week",   "إجمالي الأسبوع"),      value: "18", tone: "default" as Tone },
            ].map((s) => (
              <div key={s.label} className="flex items-center justify-between gap-2 px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 border-b border-border last:border-0">
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <span className={cn("font-mono text-xs font-semibold", {
                  "text-foreground":                          s.tone === "default",
                  "text-green-700 dark:text-green-400":  s.tone === "success",
                  "text-yellow-700   dark:text-yellow-400":    s.tone === "warning",
                  "text-red-700     dark:text-red-400":      s.tone === "danger",
                })}>{s.value}</span>
              </div>
            ))}
            <div className="px-3 sm:px-5 py-2.5 sm:py-3 border-t border-border">
              <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1.5 border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-500/10">
                {t("Retry 1 failed push","إعادة إرسال الفاشل")}
                <ArrowUpRight className="size-3.5" />
              </Button>
            </div>
          </DocCard>
        </div>
      </div>

    </div>
  )
}
