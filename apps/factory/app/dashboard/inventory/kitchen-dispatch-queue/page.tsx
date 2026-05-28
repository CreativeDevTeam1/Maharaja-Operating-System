"use client"

import * as React from "react"
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Clock,
  Eye,
  FileWarning,
  Filter,
  PackageSearch,
  ReceiptText,
  Search,
  Send,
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

type RequestStatus =
  | "APPROVED"
  | "PARTIALLY_FULFILLED"
  | "CANCELLED"
  | "FULFILLED"
  | "REJECTED"
  | "DISCREPANCY_TERMINAL"

type Priority = "Critical" | "High" | "Normal" | "Low"

type QueueRow = {
  requestId: string
  kitchen: "Main Kitchen" | "Spices Kitchen"
  requester: string
  status: RequestStatus
  approvedQuantityGrams: number
  dispatchedQuantityGrams: number
  classification: string
  sku: string
  fefoBatchHint: string
  earliestExpiry: string
  waitingHours: number
  priority: Priority
  lastUpdateTime: string
  deliveryLedgerId: string
  transferVoucherId: string
}

const queueRows: QueueRow[] = [
  {
    requestId: "KR-2034",
    kitchen: "Main Kitchen",
    requester: "Pastry Lead",
    status: "APPROVED",
    approvedQuantityGrams: 48000,
    dispatchedQuantityGrams: 0,
    classification: "Dairy",
    sku: "Heavy Cream",
    fefoBatchHint: "B-3402 / expires 2026-06-02",
    earliestExpiry: "2026-06-02",
    waitingHours: 2,
    priority: "High",
    lastUpdateTime: "12 min ago",
    deliveryLedgerId: "DL-2204",
    transferVoucherId: "TV-1831",
  },
  {
    requestId: "KR-2031",
    kitchen: "Spices Kitchen",
    requester: "Spice Prep",
    status: "PARTIALLY_FULFILLED",
    approvedQuantityGrams: 900,
    dispatchedQuantityGrams: 320,
    classification: "Spices",
    sku: "Saffron Strands",
    fefoBatchHint: "B-1190 / expires 2027-01-18",
    earliestExpiry: "2027-01-18",
    waitingHours: 51,
    priority: "Critical",
    lastUpdateTime: "8 min ago",
    deliveryLedgerId: "DL-2208",
    transferVoucherId: "TV-1828",
  },
  {
    requestId: "KR-2029",
    kitchen: "Main Kitchen",
    requester: "Bakery Lead",
    status: "APPROVED",
    approvedQuantityGrams: 125000,
    dispatchedQuantityGrams: 0,
    classification: "Dry Goods",
    sku: "Flour Type 55",
    fefoBatchHint: "B-4475 / expires 2026-09-01",
    earliestExpiry: "2026-09-01",
    waitingHours: 26,
    priority: "Normal",
    lastUpdateTime: "36 min ago",
    deliveryLedgerId: "DL-2201",
    transferVoucherId: "TV-1824",
  },
  {
    requestId: "KR-2025",
    kitchen: "Main Kitchen",
    requester: "Cold Kitchen",
    status: "PARTIALLY_FULFILLED",
    approvedQuantityGrams: 56000,
    dispatchedQuantityGrams: 42000,
    classification: "Dairy",
    sku: "Mozzarella",
    fefoBatchHint: "B-3406 / expires 2026-05-31",
    earliestExpiry: "2026-05-31",
    waitingHours: 55,
    priority: "High",
    lastUpdateTime: "1 h ago",
    deliveryLedgerId: "DL-2203",
    transferVoucherId: "TV-1819",
  },
  {
    requestId: "KR-2023",
    kitchen: "Spices Kitchen",
    requester: "Hot Kitchen",
    status: "APPROVED",
    approvedQuantityGrams: 18000,
    dispatchedQuantityGrams: 0,
    classification: "Oils",
    sku: "Olive Oil Extra Virgin",
    fefoBatchHint: "B-2510 / expires 2026-12-12",
    earliestExpiry: "2026-12-12",
    waitingHours: 8,
    priority: "Normal",
    lastUpdateTime: "2 h ago",
    deliveryLedgerId: "DL-2210",
    transferVoucherId: "TV-1817",
  },
]

const blockedStatuses: RequestStatus[] = [
  "CANCELLED",
  "FULFILLED",
  "REJECTED",
  "DISCREPANCY_TERMINAL",
]

function formatGrams(value: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} g`
}

function statusClass(status: RequestStatus) {
  if (status === "PARTIALLY_FULFILLED") {
    return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
  }

  if (status === "APPROVED") {
    return "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
  }

  return "border-border bg-muted text-muted-foreground"
}

function priorityClass(priority: Priority) {
  if (priority === "Critical") return "text-red-700 dark:text-red-400"
  if (priority === "High") return "text-yellow-700 dark:text-yellow-400"
  if (priority === "Low") return "text-muted-foreground"
  return "text-foreground"
}

export default function KitchenDispatchQueuePage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [kitchen, setKitchen] = React.useState("all")
  const [status, setStatus] = React.useState("all")
  const [priority, setPriority] = React.useState("all")
  const [sku, setSku] = React.useState("")
  const [partialOnly, setPartialOnly] = React.useState(false)
  const [over48Only, setOver48Only] = React.useState(false)

  const filteredRows = React.useMemo(() => {
    return queueRows.filter((row) => {
      const remaining = row.approvedQuantityGrams - row.dispatchedQuantityGrams

      if (kitchen !== "all" && row.kitchen !== kitchen) return false
      if (status !== "all" && row.status !== status) return false
      if (priority !== "all" && row.priority !== priority) return false
      if (partialOnly && row.status !== "PARTIALLY_FULFILLED") return false
      if (over48Only && row.waitingHours <= 48) return false
      if (sku.trim() && !row.sku.toLowerCase().includes(sku.trim().toLowerCase())) return false

      return remaining > 0
    })
  }, [kitchen, status, priority, sku, partialOnly, over48Only])

  const partialCount = filteredRows.filter((row) => row.status === "PARTIALLY_FULFILLED").length
  const overdueCount = filteredRows.filter((row) => row.waitingHours > 48).length
  const totalRemaining = filteredRows.reduce(
    (sum, row) => sum + (row.approvedQuantityGrams - row.dispatchedQuantityGrams),
    0,
  )

  function kitchenLabel(value: QueueRow["kitchen"]) {
    if (value === "Main Kitchen") return t("Main Kitchen", "المطبخ الرئيسي")
    return t("Spices Kitchen", "مطبخ التوابل")
  }

  function statusLabel(value: RequestStatus) {
    const labels: Record<RequestStatus, string> = {
      APPROVED: t("APPROVED", "معتمد"),
      PARTIALLY_FULFILLED: t("PARTIALLY_FULFILLED", "منفذ جزئيا"),
      CANCELLED: t("CANCELLED", "ملغي"),
      FULFILLED: t("FULFILLED", "مكتمل"),
      REJECTED: t("REJECTED", "مرفوض"),
      DISCREPANCY_TERMINAL: t("DISCREPANCY_TERMINAL", "مغلق بسبب اختلاف"),
    }

    return labels[value]
  }

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-hidden p-3 sm:space-y-5 sm:p-4 lg:p-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Send className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Kitchen Dispatch Queue", "قائمة صرف المطبخ")}
              </h1>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                {t("Main Inventory", "المخزن الرئيسي")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Approved or partially fulfilled kitchen requests waiting for physical dispatch.", "طلبات المطبخ المعتمدة أو المنفذة جزئيا والمنتظرة للصرف الفعلي.")}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href="/dashboard/inventory">
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            {t("Back to Goods Receiving", "العودة إلى استلام البضاعة")}
          </a>
        </Button>
      </div>

      <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
        <AlertTriangle className="size-4" />
        <AlertTitle>{t("Dispatch guardrail", "قاعدة حماية الصرف")}</AlertTitle>
        <AlertDescription>
          {t("Dispatch is disabled for cancelled, fulfilled, rejected, or discrepancy-terminal requests.", "يتم تعطيل الصرف للطلبات الملغاة أو المكتملة أو المرفوضة أو المغلقة بسبب اختلاف.")}
        </AlertDescription>
      </Alert>

      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Queued requests", "طلبات في القائمة")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{filteredRows.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Partially fulfilled", "منفذ جزئيا")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-yellow-700 dark:text-yellow-400">{partialCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Over 48h", "أكثر من 48 ساعة")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">{overdueCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Remaining balance", "الرصيد المتبقي")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{formatGrams(totalRemaining)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Filter className="size-4 text-muted-foreground" />
            {t("Filters", "الفلاتر")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Filter by kitchen, status, SKU, priority, partial requests, or overdue requests.", "فلترة حسب المطبخ أو الحالة أو الصنف أو الأولوية أو الطلبات الجزئية أو المتأخرة.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Kitchen", "المطبخ")}</Label>
              <Select value={kitchen} onValueChange={setKitchen}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All kitchens", "كل المطابخ")}</SelectItem>
                  <SelectItem value="Main Kitchen">{t("Main Kitchen", "المطبخ الرئيسي")}</SelectItem>
                  <SelectItem value="Spices Kitchen">{t("Spices Kitchen", "مطبخ التوابل")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Status", "الحالة")}</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                  <SelectItem value="APPROVED">{t("APPROVED", "معتمد")}</SelectItem>
                  <SelectItem value="PARTIALLY_FULFILLED">{t("PARTIALLY_FULFILLED", "منفذ جزئيا")}</SelectItem>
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
              <Label className="text-xs">{t("Priority", "الأولوية")}</Label>
              <Select value={priority} onValueChange={setPriority}>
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
          </div>

          <Separator />

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={partialOnly} onCheckedChange={setPartialOnly} />
              {t("Partial only", "الجزئية فقط")}
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={over48Only} onCheckedChange={setOver48Only} />
              {t("Over 48h only", "أكثر من 48 ساعة فقط")}
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Truck className="size-4 text-muted-foreground" />
            {t("Approved Dispatch Requests", "طلبات الصرف المعتمدة")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Remaining balance and FEFO pick guidance are surfaced per request.", "يتم عرض الرصيد المتبقي وإرشاد اختيار FEFO لكل طلب.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="min-w-0 max-w-full overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-28 ps-4">{t("Request ID", "رقم الطلب")}</TableHead>
                  <TableHead className="min-w-36">{t("Kitchen", "المطبخ")}</TableHead>
                  <TableHead className="min-w-36">{t("Requester", "مقدم الطلب")}</TableHead>
                  <TableHead className="min-w-44">{t("Request status", "حالة الطلب")}</TableHead>
                  <TableHead className="min-w-40">{t("Approved quantity in grams", "الكمية المعتمدة بالجرام")}</TableHead>
                  <TableHead className="min-w-40">{t("Already dispatched quantity", "الكمية المصروفة مسبقا")}</TableHead>
                  <TableHead className="min-w-40">{t("Remaining balance", "الرصيد المتبقي")}</TableHead>
                  <TableHead className="min-w-36">{t("Classification", "التصنيف")}</TableHead>
                  <TableHead className="min-w-56">{t("Earliest expiry / FEFO batch hint", "أقرب صلاحية / إرشاد FEFO")}</TableHead>
                  <TableHead className="min-w-32">{t("SLA / waiting time", "SLA / وقت الانتظار")}</TableHead>
                  <TableHead className="min-w-28">{t("Priority", "الأولوية")}</TableHead>
                  <TableHead className="min-w-32">{t("Last update time", "آخر تحديث")}</TableHead>
                  <TableHead className="sticky end-0 z-20 min-w-72 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                    {t("Actions", "الإجراءات")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((row) => {
                  const remaining = row.approvedQuantityGrams - row.dispatchedQuantityGrams
                  const isPartial = row.status === "PARTIALLY_FULFILLED"
                  const isOverdue = row.waitingHours > 48
                  const canDispatch = !blockedStatuses.includes(row.status) && remaining > 0

                  return (
                    <TableRow
                      key={row.requestId}
                      className={cn(
                        isPartial && "bg-yellow-500/[0.04] hover:bg-yellow-500/[0.07]",
                        isOverdue && "bg-red-500/[0.04] hover:bg-red-500/[0.07]",
                      )}
                    >
                      <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">
                        {row.requestId}
                      </TableCell>
                      <TableCell>{kitchenLabel(row.kitchen)}</TableCell>
                      <TableCell>{row.requester}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("h-5 text-[10px]", statusClass(row.status))}>
                          {statusLabel(row.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {formatGrams(row.approvedQuantityGrams)}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                        {formatGrams(row.dispatchedQuantityGrams)}
                      </TableCell>
                      <TableCell>
                        <span className="rounded-md bg-blue-500/10 px-2 py-1 font-mono text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                          {formatGrams(remaining)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="h-5 text-[10px]">
                          {row.classification}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2">
                          <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-foreground">{row.sku}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">{row.fefoBatchHint}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-mono text-xs tabular-nums",
                            isOverdue ? "font-semibold text-red-700 dark:text-red-400" : "text-muted-foreground",
                          )}
                        >
                          <Clock className="size-3" />
                          {row.waitingHours} h
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-xs font-semibold", priorityClass(row.priority))}>
                          {t(row.priority, row.priority === "Critical" ? "حرجة" : row.priority === "High" ? "عالية" : row.priority === "Low" ? "منخفضة" : "عادية")}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {row.lastUpdateTime}
                      </TableCell>
                      <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                        <div className="flex min-w-max items-center gap-1.5">
                          <Button variant="outline" size="xs" className="gap-1">
                            <Eye className="size-3" />
                            {t("View request", "عرض الطلب")}
                          </Button>
                          <Button size="xs" className="gap-1" disabled={!canDispatch} asChild={canDispatch}>
                            {canDispatch ? (
                              <a href="/dashboard/inventory/kitchen-dispatch-queue/record-dispatch">
                                <Truck className="size-3" />
                                {t("Record dispatch", "تسجيل الصرف")}
                              </a>
                            ) : (
                              <>
                                <Truck className="size-3" />
                                {t("Record dispatch", "تسجيل الصرف")}
                              </>
                            )}
                          </Button>
                          <Button variant="outline" size="icon-xs" aria-label={t("View DeliveryLedger", "عرض دفتر التسليم")}>
                            <BookOpen className="size-3" />
                          </Button>
                          <Button variant="outline" size="icon-xs" aria-label={t("View TransferVoucher", "عرض سند التحويل")}>
                            <ReceiptText className="size-3" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon-xs"
                            disabled={!isOverdue}
                            aria-label={t("Open exception if overdue", "فتح استثناء إذا كان متأخرا")}
                          >
                            <FileWarning className="size-3" />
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
    </div>
  )
}
