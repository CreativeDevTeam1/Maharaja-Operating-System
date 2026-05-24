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
  TabsList,
  TabsTrigger,
  TabsContent,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

// ─────────────────────────────────────────────────────────────────────────────
// Tone helpers
// ─────────────────────────────────────────────────────────────────────────────
type Tone = "default" | "warning" | "danger" | "success" | "info" | "muted"

const toneBadge: Record<Tone, string> = {
  default: "border-border bg-muted text-foreground",
  muted:   "border-border bg-muted text-muted-foreground",
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  warning: "border-amber-500/40  bg-amber-500/10  text-amber-700  dark:text-amber-400",
  danger:  "border-red-500/40    bg-red-500/10    text-red-700    dark:text-red-400",
  info:    "border-sky-500/40    bg-sky-500/10    text-sky-700    dark:text-sky-400",
}

const toneIcon: Record<Tone, string> = {
  default: "bg-muted text-muted-foreground",
  muted:   "bg-muted text-muted-foreground",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  warning: "bg-amber-500/10  text-amber-700   dark:text-amber-400",
  danger:  "bg-red-500/10    text-red-600     dark:text-red-400",
  info:    "bg-sky-500/10    text-sky-600     dark:text-sky-400",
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
        "flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-border last:border-0 transition-colors",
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
        <p className="text-sm font-medium text-foreground truncate">{label}</p>
        {meta && <p className="text-xs text-muted-foreground mt-0.5 truncate">{meta}</p>}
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
}: {
  icon: React.ElementType
  title: string
  count: number
  tone: Tone
  children: React.ReactNode
  actionLabel: string
}) {
  return (
    <Card className={cn("ring-1", {
      "ring-amber-500/20": tone === "warning",
      "ring-red-500/20":   tone === "danger",
      "ring-orange-500/20":tone === "info",
      "ring-border":       tone === "default",
    })}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon[tone])}>
              <Icon className="size-4" />
            </div>
            <CardTitle className="text-sm">{title}</CardTitle>
          </div>
          <Badge variant="outline" className={cn("font-mono text-xs h-6 px-2", toneBadge[tone])}>
            {count}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {children}
        <div className="px-5 py-3 border-t border-border">
          <Button variant="ghost" size="sm" className={cn("w-full h-8 text-xs gap-1.5 justify-center", {
            "text-amber-700 dark:text-amber-400 hover:bg-amber-500/10": tone === "warning",
            "text-red-700 dark:text-red-400 hover:bg-red-500/10":       tone === "danger",
            "text-orange-700 dark:text-orange-400 hover:bg-orange-500/10": tone === "info",
          })}>
            {actionLabel}
            <ArrowUpRight className="size-3.5" />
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
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center size-9 rounded-lg bg-muted">
            <Icon className="size-4 text-muted-foreground" />
          </div>
          <div>
            <CardTitle className="text-sm">{title}</CardTitle>
            <CardDescription className="text-[11px] mt-0.5">{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {children}
        {actionLabel && (
          <div className="px-5 py-3 border-t border-border">
            <Button variant="outline" size="sm" className="w-full h-8 text-xs gap-1.5">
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

  const now = new Date().toLocaleDateString(isRtl ? "ar-SA" : "en-GB", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  })

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1500px]">

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t("Inventory Workspace", "مساحة عمل المخزون")}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">{now}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className={cn("gap-1.5 py-1 px-2.5 text-xs", toneBadge["danger"])}>
            <AlertOctagon className="size-3" />
            {t("7 urgent", "٧ عاجل")}
          </Badge>
          <Badge variant="outline" className={cn("gap-1.5 py-1 px-2.5 text-xs", toneBadge["warning"])}>
            <Hourglass className="size-3" />
            {t("23 pending", "٢٣ معلق")}
          </Badge>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 1 — Goods Receiving
      ══════════════════════════════════════════════════════════════════════ */}
      <Card>
        <CardHeader className="pb-0">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
                <PackageCheck className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">{t("Goods Receiving", "استلام البضاعة")}</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {t("Supplier receipts, invoice upload, WAC & finance push", "استلام الموردين، رفع الفاتورة، WAC والدفع المالي")}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className={cn("font-mono text-xs h-6 px-2", toneBadge["warning"])}>
                {t("11 pending", "١١ معلق")}
              </Badge>
              <Button size="sm" className="h-8 gap-1.5 text-xs">
                <Plus className="size-3.5" />
                {t("New Receipt", "استلام جديد")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 pb-0 overflow-x-auto">
          <Tabs defaultValue="receipt-lines">
            <TabsList className="h-9 bg-muted/60 w-max min-w-full">
              <TabsTrigger value="new-receipt"    className="text-xs h-7 px-3">{t("New Supplier Receipt", "استلام مورد جديد")}</TabsTrigger>
              <TabsTrigger value="receipt-lines"  className="text-xs h-7 px-3 gap-1.5">
                {t("Receipt Lines", "أسطر الاستلام")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono">11</Badge>
              </TabsTrigger>
              <TabsTrigger value="invoice-upload" className="text-xs h-7 px-3 gap-1.5">
                {t("Invoice Upload", "رفع الفاتورة")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-red-600 dark:text-red-400 bg-red-500/10">2</Badge>
              </TabsTrigger>
              <TabsTrigger value="wac"            className="text-xs h-7 px-3 gap-1.5">
                {t("WAC Update", "تحديث WAC")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono">4</Badge>
              </TabsTrigger>
              <TabsTrigger value="finance-push"   className="text-xs h-7 px-3 gap-1.5">
                {t("Finance Push", "الدفع المالي")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-red-600 dark:text-red-400 bg-red-500/10">1</Badge>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="new-receipt" className="mt-0 border-t border-border">
              <EmptyTab label={t("Start a new supplier receipt from here.", "ابدأ استلام مورد جديد من هنا.")} />
            </TabsContent>

            <TabsContent value="receipt-lines" className="mt-0 border-t border-border">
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
                  meta={`${r.ref} · ${r.lines} ${t("lines", "أسطر")}`}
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

            <TabsContent value="invoice-upload" className="mt-0 border-t border-border">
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

            <TabsContent value="wac" className="mt-0 border-t border-border">
              {[
                { sku: t("Saffron · 10g",       "زعفران · ١٠ جم"),    old: "SAR 24.00", current: "SAR 28.40", delta: "+18.4%" },
                { sku: t("Pistachios · 1kg",    "فستق · ١ كجم"),      old: "SAR 68.00", current: "SAR 75.60", delta: "+11.2%" },
                { sku: t("Vanilla Pods · 50g",  "فانيلا · ٥٠ جم"),   old: "SAR 42.00", current: "SAR 46.10", delta: "+9.8%"  },
                { sku: t("Heavy Cream · 1L",    "كريمة · ١ لتر"),     old: "SAR 12.50", current: "SAR 13.20", delta: "+5.6%"  },
              ].map((r) => (
                <ItemRow
                  key={r.sku}
                  icon={TrendingUp}
                  label={r.sku}
                  meta={`${t("Previous WAC", "WAC السابق")}: ${r.old} → ${r.current}`}
                  tone="warning"
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400">{r.delta}</span>
                      <Button size="sm" variant="outline" className="h-7 text-xs">{t("Review", "مراجعة")}</Button>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="finance-push" className="mt-0 border-t border-border">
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
        <CardHeader className="pb-0">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
                <Utensils className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">{t("Kitchen Dispatch Queue", "قائمة صرف المطبخ")}</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {t("Approved requests, partial fulfillments & physical dispatch", "الطلبات المعتمدة، التنفيذ الجزئي والصرف الفعلي")}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className={cn("font-mono text-xs h-6 px-2", toneBadge["warning"])}>
                {t("23 pending", "٢٣ معلق")}
              </Badge>
              <Button size="sm" className="h-8 gap-1.5 text-xs">
                <Truck className="size-3.5" />
                {t("Open Queue", "فتح القائمة")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 pb-0 overflow-x-auto">
          <Tabs defaultValue="approved-requests">
            <TabsList className="h-9 bg-muted/60 w-max min-w-full">
              <TabsTrigger value="approved-requests"    className="text-xs h-7 px-3 gap-1.5">
                {t("Approved Requests", "الطلبات المعتمدة")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono">14</Badge>
              </TabsTrigger>
              <TabsTrigger value="partial-fulfillments" className="text-xs h-7 px-3 gap-1.5">
                {t("Partial Fulfillments", "تنفيذ جزئي")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono">5</Badge>
              </TabsTrigger>
              <TabsTrigger value="pending-dispatch"     className="text-xs h-7 px-3 gap-1.5">
                {t("Pending Physical Dispatch", "صرف فعلي معلق")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-red-600 dark:text-red-400 bg-red-500/10">4</Badge>
              </TabsTrigger>
              <TabsTrigger value="delivery-ledger"      className="text-xs h-7 px-3 gap-1.5">
                {t("DeliveryLedger Balance", "دفتر التسليم")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono">3</Badge>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="approved-requests" className="mt-0 border-t border-border">
              {[
                { ref: "KR-2034", station: t("Pastry Station",   "قسم المعجنات"),    lines: 12, age: "18 m",   aged: false },
                { ref: "KR-2033", station: t("Hot Kitchen",      "المطبخ الساخن"),    lines: 8,  age: "1 h 4 m",aged: false },
                { ref: "KR-2031", station: t("Cold Kitchen",     "المطبخ البارد"),    lines: 7,  age: "44 m",   aged: false },
                { ref: "KR-2029", station: t("Bakery",           "المخبز"),           lines: 15, age: "26 h",   aged: true  },
                { ref: "KR-2028", station: t("Grill Station",    "قسم الشواء"),       lines: 5,  age: "31 h",   aged: true  },
              ].map((r) => (
                <ItemRow key={r.ref} icon={CheckCircle2}
                  label={r.station} meta={`${r.ref} · ${r.lines} ${t("lines", "أسطر")}`}
                  tone={r.aged ? "danger" : "success"}
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={cn("font-mono text-xs", r.aged ? "text-red-700 dark:text-red-400 font-semibold" : "text-muted-foreground")}>
                        <Clock className="size-3 inline me-1" />{r.age}
                      </span>
                      <Button size="sm" className="h-7 text-xs">{t("Dispatch", "صرف")}</Button>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="partial-fulfillments" className="mt-0 border-t border-border">
              {[
                { ref: "KR-2027", station: t("Pastry Station", "قسم المعجنات"), issued: 8,  total: 12, missing: t("Cream Cheese, Vanilla", "كريم تشيز، فانيلا") },
                { ref: "KR-2025", station: t("Cold Kitchen",   "المطبخ البارد"),  issued: 5,  total: 9,  missing: t("Mozzarella", "موزاريلا") },
                { ref: "KR-2022", station: t("Bakery",         "المخبز"),         issued: 10, total: 15, missing: t("Flour Type 55", "دقيق نوع ٥٥") },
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

            <TabsContent value="pending-dispatch" className="mt-0 border-t border-border">
              {[
                { ref: "KR-2030", station: t("Pastry Station", "قسم المعجنات"), lines: 12, approved: "2 h ago",  approvedAr: "قبل ٢ ساعات" },
                { ref: "KR-2026", station: t("Bakery",         "المخبز"),        lines: 8,  approved: "4 h ago",  approvedAr: "قبل ٤ ساعات" },
                { ref: "KR-2024", station: t("Cold Kitchen",   "المطبخ البارد"),  lines: 6,  approved: "6 h ago",  approvedAr: "قبل ٦ ساعات" },
                { ref: "KR-2023", station: t("Hot Kitchen",    "المطبخ الساخن"),  lines: 5,  approved: "8 h ago",  approvedAr: "قبل ٨ ساعات" },
              ].map((r) => (
                <ItemRow key={r.ref} icon={Truck}
                  label={r.station}
                  meta={`${r.ref} · ${t("Approved", "معتمد")} ${isRtl ? r.approvedAr : r.approved}`}
                  tone="danger"
                  right={
                    <Button size="sm" className="h-7 text-xs">{t("Record Dispatch", "تسجيل الصرف")}</Button>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="delivery-ledger" className="mt-0 border-t border-border">
              {[
                { ref: "DL-2204", station: t("Pastry Station", "قسم المعجنات"), balance: t("Open — 3 entries pending", "مفتوح — ٣ قيود معلقة"),  tone: "warning" as Tone },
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
        <CardHeader className="pb-0">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["info"])}>
                <Building2 className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">{t("Branch Direct Distribution", "التوزيع المباشر للفروع")}</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {t("GM-approved branch lines, dispatch qty & confirmation status", "خطوط فروع معتمدة من المدير العام، كمية الصرف وحالة التأكيد")}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className={cn("font-mono text-xs h-6 px-2", toneBadge["info"])}>
                {t("8 pending", "٨ معلق")}
              </Badge>
              <Button size="sm" className="h-8 gap-1.5 text-xs">
                <Truck className="size-3.5" />
                {t("Record Dispatch", "تسجيل صرف")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 pb-0 overflow-x-auto">
          <Tabs defaultValue="gm-approved">
            <TabsList className="h-9 bg-muted/60 w-max min-w-full">
              <TabsTrigger value="gm-approved"    className="text-xs h-7 px-3 gap-1.5">
                {t("GM-Approved Lines", "خطوط معتمدة")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono">5</Badge>
              </TabsTrigger>
              <TabsTrigger value="dispatch-qty"   className="text-xs h-7 px-3">{t("Dispatch Quantity", "كمية الصرف")}</TabsTrigger>
              <TabsTrigger value="confirmation"   className="text-xs h-7 px-3 gap-1.5">
                {t("Branch Confirmation", "تأكيد الفرع")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-amber-600 dark:text-amber-400 bg-amber-500/10">2</Badge>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="gm-approved" className="mt-0 border-t border-border">
              {[
                { ref: "BR-1817", branch: t("Jeddah Corniche",   "كورنيش جدة"),    lines: 24, approved: t("Today 09:15", "اليوم ٩:١٥") },
                { ref: "BR-1816", branch: t("Riyadh Olaya",      "الرياض العليا"), lines: 18, approved: t("Today 08:00", "اليوم ٨:٠٠") },
                { ref: "BR-1815", branch: t("Dammam Centre",     "مركز الدمام"),   lines: 9,  approved: t("Yesterday",   "أمس") },
                { ref: "BR-1814", branch: t("Khobar Mall",       "خبر مول"),       lines: 14, approved: t("Yesterday",   "أمس") },
                { ref: "BR-1813", branch: t("Makkah Branch",     "فرع مكة"),       lines: 7,  approved: t("2 days ago",  "قبل يومين") },
              ].map((r) => (
                <ItemRow key={r.ref} icon={Building2}
                  label={r.branch} meta={`${r.ref} · ${r.lines} ${t("lines", "أسطر")} · ${t("Approved", "معتمد")}: ${r.approved}`}
                  tone="info"
                  right={
                    <Button size="sm" className="h-7 text-xs shrink-0">{t("Dispatch", "صرف")}</Button>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="dispatch-qty" className="mt-0 border-t border-border">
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
                        <p className={cn("font-mono text-[11px]", r.variance !== "0" ? "text-amber-700 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400")}>
                          {r.variance === "0" ? t("No variance","لا انحراف") : r.variance}
                        </p>
                      </div>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="confirmation" className="mt-0 border-t border-border">
              {[
                { ref: "BR-1812", branch: t("Jeddah Corniche", "كورنيش جدة"),    confirmed: true,  note: "" },
                { ref: "BR-1811", branch: t("Riyadh Olaya",    "الرياض العليا"), confirmed: false, note: t("Not confirmed after 18 h", "لم يتأكد بعد ١٨ ساعة") },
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
        <CardHeader className="pb-0">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["info"])}>
                <UserMinus className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">{t("Employee Consumption", "استهلاك الموظفين")}</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {t("Daily consumption records by SKU quantity in grams", "سجلات الاستهلاك اليومي بالكمية بالجرام")}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className={cn("font-mono text-xs h-6 px-2", toneBadge["warning"])}>
                {t("6 pending GM", "٦ بانتظار المدير")}
              </Badge>
              <Button size="sm" className="h-8 gap-1.5 text-xs">
                <Plus className="size-3.5" />
                {t("Record Consumption", "تسجيل استهلاك")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 pb-0 overflow-x-auto">
          <Tabs defaultValue="todays-records">
            <TabsList className="h-9 bg-muted/60 w-max min-w-full">
              <TabsTrigger value="todays-records"   className="text-xs h-7 px-3 gap-1.5">
                {t("Today's Records", "سجلات اليوم")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono">12</Badge>
              </TabsTrigger>
              <TabsTrigger value="pending-gm"       className="text-xs h-7 px-3 gap-1.5">
                {t("Pending GM Approval", "بانتظار المدير")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-amber-600 dark:text-amber-400 bg-amber-500/10">6</Badge>
              </TabsTrigger>
              <TabsTrigger value="approved-today"   className="text-xs h-7 px-3 gap-1.5">
                {t("Approved Today", "معتمد اليوم")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">8</Badge>
              </TabsTrigger>
              <TabsTrigger value="total-grams"      className="text-xs h-7 px-3">{t("Total Grams Today", "إجمالي الجرام")}</TabsTrigger>
            </TabsList>

            <TabsContent value="todays-records" className="mt-0 border-t border-border">
              {[
                { emp: t("Ahmed Al-Rashidi",  "أحمد الراشدي"),  sku: t("Cream 35% · 200g",  "كريمة ٣٥٪ · ٢٠٠ جم"), grams: "200 g", status: "approved"  as const },
                { emp: t("Sara Al-Dossari",   "سارة الدوسري"),  sku: t("Butter · 100g",     "زبدة · ١٠٠ جم"),      grams: "100 g", status: "pending"   as const },
                { emp: t("Khalid Mansour",    "خالد منصور"),    sku: t("Mozzarella · 150g", "موزاريلا · ١٥٠ جم"),  grams: "150 g", status: "approved"  as const },
                { emp: t("Nora Al-Qahtani",   "نورة القحطاني"), sku: t("Cream Cheese · 80g","كريم تشيز · ٨٠ جم"),  grams: "80 g",  status: "rejected"  as const },
                { emp: t("Omar Al-Harbi",     "عمر الحربي"),    sku: t("Olive Oil · 50g",   "زيت زيتون · ٥٠ جم"),  grams: "50 g",  status: "pending"   as const },
              ].map((r) => (
                <ItemRow key={r.emp + r.sku} icon={UserMinus}
                  label={r.emp} meta={r.sku}
                  tone={r.status === "approved" ? "success" : r.status === "rejected" ? "danger" : "warning"}
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs text-muted-foreground">{r.grams}</span>
                      <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", {
                        [toneBadge.success]: r.status === "approved",
                        [toneBadge.warning]: r.status === "pending",
                        [toneBadge.danger]:  r.status === "rejected",
                      })}>
                        {r.status === "approved" ? t("Approved","معتمد") : r.status === "rejected" ? t("Rejected","مرفوض") : t("Pending","معلق")}
                      </Badge>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="pending-gm" className="mt-0 border-t border-border">
              {[
                { emp: t("Sara Al-Dossari",  "سارة الدوسري"),  sku: t("Butter · 100g",      "زبدة · ١٠٠ جم"),      grams: "100 g", submitted: "2 h ago" },
                { emp: t("Omar Al-Harbi",    "عمر الحربي"),    sku: t("Olive Oil · 50g",    "زيت زيتون · ٥٠ جم"),  grams: "50 g",  submitted: "3 h ago" },
                { emp: t("Layla Al-Shehri",  "ليلى الشهري"),   sku: t("Saffron · 2g",       "زعفران · ٢ جم"),      grams: "2 g",   submitted: "3 h ago" },
                { emp: t("Faisal Al-Otaibi", "فيصل العتيبي"),  sku: t("Vanilla Extract · 5g","فانيلا · ٥ جم"),     grams: "5 g",   submitted: "5 h ago" },
                { emp: t("Rana Al-Zahrani",  "رنا الزهراني"),  sku: t("Cream 35% · 250g",   "كريمة ٣٥٪ · ٢٥٠ جم"), grams: "250 g", submitted: "6 h ago" },
                { emp: t("Turki Al-Ghamdi",  "تركي الغامدي"),  sku: t("Cheddar · 120g",     "شيدر · ١٢٠ جم"),      grams: "120 g", submitted: "7 h ago" },
              ].map((r) => (
                <ItemRow key={r.emp + r.sku} icon={Hourglass}
                  label={r.emp} meta={`${r.sku} · ${t("Submitted", "أُرسل")}: ${r.submitted}`}
                  tone="warning"
                  right={<span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 shrink-0">{r.grams}</span>}
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="approved-today" className="mt-0 border-t border-border">
              {[
                { emp: t("Ahmed Al-Rashidi", "أحمد الراشدي"),  sku: t("Cream 35% · 200g",  "كريمة ٣٥٪ · ٢٠٠ جم"), grams: "200 g" },
                { emp: t("Khalid Mansour",   "خالد منصور"),    sku: t("Mozzarella · 150g", "موزاريلا · ١٥٠ جم"),  grams: "150 g" },
                { emp: t("Hind Al-Mutairi",  "هند المطيري"),   sku: t("Butter · 80g",      "زبدة · ٨٠ جم"),       grams: "80 g"  },
                { emp: t("Badr Al-Anazi",    "بدر العنزي"),    sku: t("Olive Oil · 30g",   "زيت زيتون · ٣٠ جم"),  grams: "30 g"  },
                { emp: t("Reem Al-Harbi",    "ريم الحربي"),    sku: t("Cream Cheese · 60g","كريم تشيز · ٦٠ جم"),  grams: "60 g"  },
              ].map((r) => (
                <ItemRow key={r.emp + r.sku} icon={CheckCircle2}
                  label={r.emp} meta={r.sku}
                  tone="success"
                  right={<span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">{r.grams}</span>}
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="total-grams" className="mt-0 border-t border-border">
              <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: t("Total today",       "إجمالي اليوم"),       value: "4,820 g", tone: "default" as Tone },
                  { label: t("Approved",          "معتمد"),             value: "3,640 g", tone: "success" as Tone },
                  { label: t("Pending GM",        "بانتظار المدير"),    value: "927 g",   tone: "warning" as Tone },
                  { label: t("Rejected",          "مرفوض"),             value: "253 g",   tone: "danger"  as Tone },
                ].map((s) => (
                  <div key={s.label} className={cn("rounded-xl p-4 border", {
                    "bg-muted/40 border-border":              s.tone === "default",
                    "bg-emerald-500/10 border-emerald-500/20":s.tone === "success",
                    "bg-amber-500/10  border-amber-500/20":   s.tone === "warning",
                    "bg-red-500/10    border-red-500/20":     s.tone === "danger",
                  })}>
                    <p className={cn("text-[11px] font-medium", {
                      "text-muted-foreground":                    s.tone === "default",
                      "text-emerald-700 dark:text-emerald-400":   s.tone === "success",
                      "text-amber-700   dark:text-amber-400":     s.tone === "warning",
                      "text-red-700     dark:text-red-400":       s.tone === "danger",
                    })}>{s.label}</p>
                    <p className={cn("text-xl font-bold font-mono tabular-nums mt-1", {
                      "text-foreground":                          s.tone === "default",
                      "text-emerald-700 dark:text-emerald-400":  s.tone === "success",
                      "text-amber-700   dark:text-amber-400":    s.tone === "warning",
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
        <CardHeader className="pb-0">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["warning"])}>
                <SlidersHorizontal className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">{t("Inventory Adjustments", "تسويات المخزون")}</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {t("Spoilage, count variance, expiry write-offs & other adjustments", "تلف، انحراف جرد، شطب الصلاحية، وتسويات أخرى")}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className={cn("font-mono text-xs h-6 px-2", toneBadge["warning"])}>
                {t("9 pending", "٩ معلق")}
              </Badge>
              <Button size="sm" className="h-8 gap-1.5 text-xs">
                <Plus className="size-3.5" />
                {t("Create Adjustment", "إنشاء تسوية")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 pb-0 overflow-x-auto">
          <Tabs defaultValue="pending">
            <TabsList className="h-9 bg-muted/60 w-max min-w-full">
              <TabsTrigger value="pending"       className="text-xs h-7 px-3 gap-1.5">
                {t("Pending Approvals", "بانتظار الموافقة")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-amber-600 dark:text-amber-400 bg-amber-500/10">9</Badge>
              </TabsTrigger>
              <TabsTrigger value="approved-week" className="text-xs h-7 px-3 gap-1.5">
                {t("Approved This Week", "معتمد هذا الأسبوع")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">14</Badge>
              </TabsTrigger>
              <TabsTrigger value="rejected-week" className="text-xs h-7 px-3 gap-1.5">
                {t("Rejected This Week", "مرفوض هذا الأسبوع")}
                <Badge variant="secondary" className="h-4 text-[10px] px-1 font-mono text-red-600 dark:text-red-400 bg-red-500/10">2</Badge>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="mt-0 border-t border-border">
              {[
                { ref: "ADJ-0118", type: t("Count Variance",  "انحراف جرد"),  sku: t("Cold storage cycle count", "جرد الثلاجة"),       qty: "-42 units", tone: "warning" as Tone },
                { ref: "ADJ-0117", type: t("Spoilage",        "تلف"),         sku: t("Cream Cheese 2kg × 4",    "كريم تشيز ٢كجم × ٤"), qty: "-4 units",  tone: "warning" as Tone },
                { ref: "ADJ-0116", type: t("Expiry Write-off","شطب صلاحية"), sku: t("Heavy Cream batch B-3398","كريمة دفعة B-3398"),  qty: "-8 units",  tone: "danger"  as Tone },
                { ref: "ADJ-0115", type: t("Spoilage",        "تلف"),         sku: t("Mozzarella 5kg × 2",      "موزاريلا ٥كجم × ٢"),  qty: "-2 units",  tone: "warning" as Tone },
                { ref: "ADJ-0114", type: t("Other",           "أخرى"),        sku: t("Recount — dry storage",   "إعادة جرد المستودع"),  qty: "+6 units",  tone: "info"    as Tone },
                { ref: "ADJ-0113", type: t("Expiry Write-off","شطب صلاحية"), sku: t("Cream Cheese batch B-3318","كريم تشيز دفعة B-3318"), qty: "-12 units",tone: "danger" as Tone },
                { ref: "ADJ-0112", type: t("Count Variance",  "انحراف جرد"),  sku: t("Dry goods monthly count", "جرد الجاف الشهري"),     qty: "-3 units",  tone: "warning" as Tone },
                { ref: "ADJ-0111", type: t("Other",           "أخرى"),        sku: t("Transfer correction",     "تصحيح تحويل"),          qty: "+2 units",  tone: "info"    as Tone },
                { ref: "ADJ-0110", type: t("Spoilage",        "تلف"),         sku: t("Butter 500g × 6",         "زبدة ٥٠٠ جم × ٦"),      qty: "-6 units",  tone: "warning" as Tone },
              ].map((r) => (
                <ItemRow key={r.ref} icon={SlidersHorizontal}
                  label={`${r.type} — ${r.sku}`} meta={r.ref}
                  tone={r.tone}
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={cn("font-mono text-xs font-semibold", {
                        "text-red-700 dark:text-red-400":    r.qty.startsWith("-"),
                        "text-emerald-700 dark:text-emerald-400": r.qty.startsWith("+"),
                      })}>{r.qty}</span>
                      <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.warning)}>
                        {t("Pending","معلق")}
                      </Badge>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="approved-week" className="mt-0 border-t border-border">
              {[
                { ref: "ADJ-0109", type: t("Spoilage",       "تلف"),         sku: t("Vanilla Pods × 3",        "فانيلا × ٣"),         qty: "-3 units",  approvedBy: "GM" },
                { ref: "ADJ-0108", type: t("Count Variance", "انحراف جرد"),  sku: t("Cold storage Mon count",  "جرد الثلاجة الاثنين"), qty: "-8 units",  approvedBy: "GM" },
                { ref: "ADJ-0107", type: t("Expiry",         "صلاحية"),      sku: t("Heavy Cream batch B-3390","كريمة B-3390"),        qty: "-4 units",  approvedBy: "GM" },
              ].map((r) => (
                <ItemRow key={r.ref} icon={CheckCircle2}
                  label={`${r.type} — ${r.sku}`} meta={`${r.ref} · ${t("Approved by","اعتمده")} ${r.approvedBy}`}
                  tone="success"
                  right={
                    <span className={cn("font-mono text-xs font-semibold shrink-0", r.qty.startsWith("-") ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400")}>
                      {r.qty}
                    </span>
                  }
                  onClick={() => {}}
                />
              ))}
            </TabsContent>

            <TabsContent value="rejected-week" className="mt-0 border-t border-border">
              {[
                { ref: "ADJ-0106", type: t("Spoilage",       "تلف"),        sku: t("Cream Cheese × 10", "كريم تشيز × ١٠"), qty: "-10 units", reason: t("Insufficient documentation","توثيق غير كافٍ") },
                { ref: "ADJ-0105", type: t("Count Variance", "انحراف جرد"), sku: t("Dry goods",         "منتجات جافة"),     qty: "-5 units",  reason: t("Recount required",        "يستلزم إعادة جرد") },
              ].map((r) => (
                <ItemRow key={r.ref} icon={XCircle}
                  label={`${r.type} — ${r.sku}`} meta={`${r.ref} · ${t("Reason","السبب")}: ${r.reason}`}
                  tone="danger"
                  right={
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-semibold text-red-700 dark:text-red-400">{r.qty}</span>
                      <Button size="sm" variant="outline" className="h-7 text-xs">{t("Resubmit","إعادة إرسال")}</Button>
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
          ROW 6 — Alerts & Monitoring (cards)
      ══════════════════════════════════════════════════════════════════════ */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["danger"])}>
            <BadgeAlert className="size-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">{t("Alerts & Monitoring", "التنبيهات والمراقبة")}</h2>
            <p className="text-xs text-muted-foreground">{t("Live inventory risk across all categories", "مخاطر المخزون الحية عبر جميع الفئات")}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 [&>*:last-child:nth-child(odd)]:sm:col-span-2 gap-4">

          {/* Low Stock */}
          <AlertCard icon={AlertTriangle} title={t("Low Stock","مخزون منخفض")} count={18} tone="warning"
            actionLabel={t("View all low-stock items","عرض جميع الأصناف المنخفضة")}>
            {[
              { name: t("Flour Type 55 · 25kg","دقيق ٥٥ · ٢٥كجم"),    val: "8",  reorder: "20" },
              { name: t("Olive Oil EV · 5L",   "زيت زيتون · ٥ لتر"),  val: "3",  reorder: "10" },
              { name: t("Cheddar · 1kg",        "شيدر · ١ كجم"),        val: "5",  reorder: "15" },
              { name: t("Butter · 500g",        "زبدة · ٥٠٠ جم"),       val: "7",  reorder: "20" },
              { name: t("Yeast · 500g",         "خميرة · ٥٠٠ جم"),      val: "4",  reorder: "10" },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <span className="text-xs text-foreground truncate">{item.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400">{item.val} units</span>
                </div>
              </div>
            ))}
          </AlertCard>

          {/* Expiry Alerts */}
          <AlertCard icon={Calendar} title={t("Expiry Alerts","تنبيهات الصلاحية")} count={7} tone="danger"
            actionLabel={t("Review expiry queue","مراجعة قائمة الصلاحية")}>
            {[
              { name: t("Cream Cheese · B-3318","كريم تشيز · B-3318"), val: t("Expired","منتهية"),   tone: "danger"  as Tone, units: "12" },
              { name: t("Mozzarella · B-3402",  "موزاريلا · B-3402"),   val: t("6 days", "٦ أيام"),  tone: "warning" as Tone, units: "24" },
              { name: t("Heavy Cream · B-3398", "كريمة · B-3398"),      val: t("12 days","١٢ يوم"),  tone: "warning" as Tone, units: "8"  },
              { name: t("Butter · B-3405",      "زبدة · B-3405"),       val: t("18 days","١٨ يوم"),  tone: "warning" as Tone, units: "16" },
              { name: t("Yogurt · B-3411",      "زبادي · B-3411"),      val: t("21 days","٢١ يوم"),  tone: "warning" as Tone, units: "30" },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <span className="text-xs text-foreground truncate">{item.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn("font-mono text-xs font-semibold", {
                    "text-red-700 dark:text-red-400":   item.tone === "danger",
                    "text-amber-700 dark:text-amber-400": item.tone === "warning",
                  })}>{item.val}</span>
                </div>
              </div>
            ))}
          </AlertCard>

          {/* WAC Price Spikes */}
          <AlertCard icon={TrendingUp} title={t("WAC Price Spikes","ارتفاع أسعار WAC")} count={4} tone="warning"
            actionLabel={t("Review WAC variances","مراجعة انحرافات WAC")}>
            {[
              { name: t("Saffron · 10g",      "زعفران · ١٠ جم"),    delta: "+18.4%", old: "SAR 24.00" },
              { name: t("Pistachios · 1kg",   "فستق · ١ كجم"),      delta: "+11.2%", old: "SAR 68.00" },
              { name: t("Vanilla Pods · 50g", "فانيلا · ٥٠ جم"),    delta: "+9.8%",  old: "SAR 42.00" },
              { name: t("Saffron Strands",    "زعفران خيوط"),        delta: "+7.3%",  old: "SAR 85.00" },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="min-w-0">
                  <p className="text-xs text-foreground truncate">{item.name}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">{t("Prev","السابق")}: {item.old}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400 shrink-0">{item.delta}</span>
              </div>
            ))}
          </AlertCard>

          {/* Delivery Exceptions >48h */}
          <AlertCard icon={FileWarning} title={t("Delivery >48 h","توصيل >٤٨ ساعة")} count={2} tone="danger"
            actionLabel={t("Review all exceptions","مراجعة الاستثناءات")}>
            {[
              { ref: "EX-0442", party: t("Gulf Supply Co.","شركة الخليج"),  age: "62 h", lines: "3", note: t("Qty variance","انحراف كمية") },
              { ref: "EX-0440", party: t("Spice Route Co.","طريق التوابل"), age: "51 h", lines: "2", note: t("Short delivery","توصيل ناقص") },
            ].map((item) => (
              <div key={item.ref} className="px-5 py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-foreground">{item.ref}</span>
                  <span className="font-mono text-xs font-semibold text-red-700 dark:text-red-400">{item.age}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{item.party}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{item.note} · {item.lines} {t("lines","أسطر")}</p>
              </div>
            ))}
          </AlertCard>

          {/* Finance Push Failures */}
          <AlertCard icon={AlertCircle} title={t("Finance Push Failures","فشل الدفع المالي")} count={1} tone="danger"
            actionLabel={t("Retry failed push","إعادة الإرسال الفاشل")}>
            <div className="px-5 py-4">
              <div className="rounded-xl border border-red-500/30 bg-red-500/[0.06] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-red-700 dark:text-red-400">INV-9913</span>
                  <Badge variant="outline" className={cn("h-5 text-[10px] px-1.5", toneBadge.danger)}>
                    {t("Failed","فشل")}
                  </Badge>
                </div>
                <p className="text-xs text-foreground font-medium">{t("Gulf Supply Co.","شركة الخليج للإمداد")}</p>
                <p className="font-mono text-sm font-bold text-foreground">SAR 18,640</p>
                <p className="text-[11px] text-muted-foreground">{t("Failed 3 times — Finance system timeout","فشل ٣ مرات — انتهاء مهلة نظام المالية")}</p>
              </div>
            </div>
          </AlertCard>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ROW 7 — Documents (cards)
      ══════════════════════════════════════════════════════════════════════ */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <div className={cn("flex items-center justify-center size-9 rounded-lg", toneIcon["default"])}>
            <FileStack className="size-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">{t("Documents", "المستندات")}</h2>
            <p className="text-xs text-muted-foreground">{t("PurchaseInvoices, TransferVouchers, StockMovements, DeliveryLedgers & FinancialPushLog", "فواتير الشراء، سندات التحويل، حركات المخزون، دفاتر التسليم وسجل الدفع")}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 [&>*:last-child:nth-child(odd)]:sm:col-span-2 gap-4">

          {/* Purchase Invoices */}
          <DocCard icon={ReceiptText} title={t("Purchase Invoices","فواتير الشراء")}
            description={t("Supplier invoices & finance status","فواتير الموردين وحالة المالية")}
            actionLabel={t("View all invoices","عرض جميع الفواتير")}>
            {[
              { ref: "INV-9914", party: t("Al-Noor Trading","النور التجارية"),  amt: "SAR 42,180", status: "pushed"  as const },
              { ref: "INV-9913", party: t("Gulf Supply Co.","شركة الخليج"),     amt: "SAR 18,640", status: "failed"  as const },
              { ref: "INV-9912", party: t("Spice Route Co.","طريق التوابل"),    amt: "SAR 6,420",  status: "pending" as const },
              { ref: "INV-9911", party: t("Fresh Farms Ltd.","مزارع الطازج"),  amt: "SAR 9,100",  status: "pending" as const },
            ].map((d) => (
              <div key={d.ref} className="flex items-center justify-between gap-2 px-5 py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-foreground">{d.ref}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{d.party}</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="font-mono text-xs font-semibold text-foreground">{d.amt}</span>
                  <Badge variant="outline" className={cn("h-4 text-[10px] px-1.5", {
                    [toneBadge.success]: d.status === "pushed",
                    [toneBadge.danger]:  d.status === "failed",
                    [toneBadge.warning]: d.status === "pending",
                  })}>
                    {d.status === "pushed" ? t("Pushed","تم") : d.status === "failed" ? t("Failed","فشل") : t("Pending","معلق")}
                  </Badge>
                </div>
              </div>
            ))}
          </DocCard>

          {/* Transfer Vouchers */}
          <DocCard icon={Truck} title={t("Transfer Vouchers","سندات التحويل")}
            description={t("Branch stock transfer records","سجلات تحويل المخزون للفروع")}
            actionLabel={t("View all vouchers","عرض جميع السندات")}>
            {[
              { ref: "TV-1817", branch: t("Jeddah Corniche","كورنيش جدة"),    lines: 24, status: "issued"  as const },
              { ref: "TV-1816", branch: t("Riyadh Olaya","الرياض العليا"),    lines: 18, status: "issued"  as const },
              { ref: "TV-1815", branch: t("Dammam Centre","مركز الدمام"),     lines: 9,  status: "pending" as const },
              { ref: "TV-1814", branch: t("Khobar Mall","خبر مول"),           lines: 14, status: "issued"  as const },
            ].map((d) => (
              <div key={d.ref} className="flex items-center justify-between gap-2 px-5 py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-foreground">{d.ref}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{d.branch}</p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="font-mono text-xs text-muted-foreground">{d.lines} {t("lines","أسطر")}</span>
                  <Badge variant="outline" className={cn("h-4 text-[10px] px-1.5", d.status === "issued" ? toneBadge.success : toneBadge.warning)}>
                    {d.status === "issued" ? t("Issued","صادر") : t("Pending","معلق")}
                  </Badge>
                </div>
              </div>
            ))}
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
              <div key={s.label} className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-border last:border-0">
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <span className={cn("font-mono text-xs font-semibold", {
                  "text-foreground":                         s.tone === "default",
                  "text-emerald-700 dark:text-emerald-400":  s.tone === "success",
                  "text-sky-700     dark:text-sky-400":      s.tone === "info",
                  "text-amber-700   dark:text-amber-400":    s.tone === "warning",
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
              <div key={d.ref} className="flex items-center justify-between gap-2 px-5 py-3 border-b border-border last:border-0 hover:bg-muted/40 transition-colors cursor-pointer">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-foreground">{d.ref}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{d.party}</p>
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
              <div key={s.label} className="flex items-center justify-between gap-2 px-5 py-2.5 border-b border-border last:border-0">
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <span className={cn("font-mono text-xs font-semibold", {
                  "text-foreground":                          s.tone === "default",
                  "text-emerald-700 dark:text-emerald-400":  s.tone === "success",
                  "text-amber-700   dark:text-amber-400":    s.tone === "warning",
                  "text-red-700     dark:text-red-400":      s.tone === "danger",
                })}>{s.value}</span>
              </div>
            ))}
            <div className="px-5 py-3 border-t border-border">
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
