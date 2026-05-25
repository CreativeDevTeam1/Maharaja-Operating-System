"use client"

import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  PackageSearch,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  UserMinus,
} from "lucide-react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Calendar,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

type SkuOption = {
  id: string
  name: string
  allowsEmployeeConsumption: boolean
  availableUnexpiredGrams: number
  currentWac: number
  fefoBatch: string
  expiredSkipped: number
}

type ConsumptionLine = {
  id: string
  employeeGroup: string
  skuId: string
  quantityGrams: string
  notes: string
}

const employees = [
  "Production Shift A",
  "Production Shift B",
  "Warehouse Team",
  "Maintenance Team",
  "Ahmed Hassan",
]

const skuOptions: SkuOption[] = [
  {
    id: "sku-water",
    name: "Staff Water 500ml",
    allowsEmployeeConsumption: true,
    availableUnexpiredGrams: 86000,
    currentWac: 0.004,
    fefoBatch: "EC-B-1021 / expires 2026-08-01",
    expiredSkipped: 0,
  },
  {
    id: "sku-meal",
    name: "Staff Meal Pack",
    allowsEmployeeConsumption: true,
    availableUnexpiredGrams: 42000,
    currentWac: 0.018,
    fefoBatch: "EC-B-1044 / expires 2026-05-30",
    expiredSkipped: 1,
  },
  {
    id: "sku-saffron",
    name: "Saffron Strands",
    allowsEmployeeConsumption: false,
    availableUnexpiredGrams: 900,
    currentWac: 8.5,
    fefoBatch: "RAW-B-1190 / expires 2027-01-18",
    expiredSkipped: 0,
  },
]

function formatGrams(value: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} g`
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0)
}

function parseDateValue(value: string) {
  if (!value) return undefined
  const [year, month, day] = value.split("-").map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

function formatDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function newLine(): ConsumptionLine {
  return {
    id: crypto.randomUUID(),
    employeeGroup: employees[0],
    skuId: skuOptions[0].id,
    quantityGrams: "1000",
    notes: "",
  }
}

function DatePicker({
  value,
  onChange,
  placeholder,
  dir,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  dir?: "ltr" | "rtl"
}) {
  const [open, setOpen] = React.useState(false)
  const selected = parseDateValue(value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn("h-9 w-full justify-start gap-2 px-2.5 text-start font-normal", !value && "text-muted-foreground")}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate" dir="ltr">{value || placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align={dir === "rtl" ? "end" : "start"} className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            if (!date) return
            onChange(formatDateValue(date))
            setOpen(false)
          }}
          captionLayout="dropdown"
        />
      </PopoverContent>
    </Popover>
  )
}

function SummaryItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-2 text-sm font-semibold text-foreground">{value}</div>
    </div>
  )
}

function ValidationItem({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2.5">
      {ok ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600 dark:text-green-400" />
      ) : (
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  )
}

export default function EmployeeConsumptionRecordPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [recordDate, setRecordDate] = React.useState(formatDateValue(new Date()))
  const [lines, setLines] = React.useState<ConsumptionLine[]>([newLine()])
  const [submitted, setSubmitted] = React.useState(false)
  const [draftSaved, setDraftSaved] = React.useState(false)

  const lineDetails = React.useMemo(
    () =>
      lines.map((line) => {
        const sku = skuOptions.find((item) => item.id === line.skuId) ?? skuOptions[0]
        const quantity = Number(line.quantityGrams)
        const estimatedCost = Number.isFinite(quantity) ? quantity * sku.currentWac : 0
        const errors = [
          !sku.allowsEmployeeConsumption ? "SKU must allow EMPLOYEE_CONSUMPTION" : "",
          !Number.isFinite(quantity) || quantity <= 0 ? "Quantity must be greater than zero" : "",
          !Number.isInteger(quantity) ? "Quantity must be in grams" : "",
          quantity > sku.availableUnexpiredGrams ? "Enough unexpired stock must be available" : "",
          sku.availableUnexpiredGrams - quantity < 0 ? "No negative stock" : "",
        ].filter(Boolean)

        return { line, sku, quantity, estimatedCost, errors }
      }),
    [lines],
  )

  const totalQuantity = lineDetails.reduce((sum, item) => sum + Math.max(Number.isFinite(item.quantity) ? item.quantity : 0, 0), 0)
  const totalEstimatedCost = lineDetails.reduce((sum, item) => sum + Math.max(item.estimatedCost, 0), 0)
  const hasErrors = lineDetails.some((item) => item.errors.length > 0)
  const expiredSkippedCount = lineDetails.reduce((sum, item) => sum + item.sku.expiredSkipped, 0)

  function updateLine(id: string, patch: Partial<ConsumptionLine>) {
    setSubmitted(false)
    setDraftSaved(false)
    setLines((current) => current.map((line) => (line.id === id ? { ...line, ...patch } : line)))
  }

  function addLine() {
    setLines((current) => [...current, newLine()])
  }

  function removeLine(id: string) {
    setLines((current) => (current.length === 1 ? current : current.filter((line) => line.id !== id)))
  }

  function submitForApproval() {
    const submittedAt = new Date()
    const payload = {
      recordId: `EC-${submittedAt.getFullYear()}${String(submittedAt.getMonth() + 1).padStart(2, "0")}${String(submittedAt.getDate()).padStart(2, "0")}-${String(submittedAt.getTime()).slice(-5)}`,
      status: "Pending GM Approval",
      submittedBy: "Inventory Manager",
      submittedAt: submittedAt.toLocaleString("en-GB", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      decidedBy: null,
      decisionTime: null,
      rejectionReason: null,
      date: recordDate,
      totalQuantity,
      totalEstimatedCost,
      transferVoucherId: `EC-TV-${recordDate.replaceAll("-", "")}-PENDING`,
      financialPushStatus: "Not triggered until approval",
      stockMovementId: null,
      lines: lineDetails.map(({ line, sku, quantity, estimatedCost }) => ({
        employeeGroup: line.employeeGroup,
        sku: sku.name,
        quantityGrams: quantity,
        classification: "EMPLOYEE_CONSUMPTION",
        wacCost: estimatedCost,
        notes: line.notes || "Daily authorized staff consumption",
        fefoBatch: sku.fefoBatch,
      })),
    }

    sessionStorage.setItem("maharaja_last_employee_consumption", JSON.stringify(payload))
    setSubmitted(true)
    window.location.href = "/dashboard/inventory/employee-consumption-record/approval-status"
  }

  function statusLabel(errors: string[]) {
    if (!errors.length) return t("Valid", "صالح")
    const labels: Record<string, string> = {
      "SKU must allow EMPLOYEE_CONSUMPTION": t("SKU not allowed", "الصنف غير مسموح"),
      "Quantity must be greater than zero": t("Quantity must be > 0", "الكمية يجب أن تكون أكبر من صفر"),
      "Quantity must be in grams": t("Quantity must be grams", "الكمية يجب أن تكون بالجرام"),
      "Enough unexpired stock must be available": t("Insufficient unexpired stock", "مخزون غير منتهي غير كاف"),
      "No negative stock": t("Negative stock blocked", "تم منع الرصيد السالب"),
    }
    return labels[errors[0]] ?? errors[0]
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <UserMinus className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Employee Consumption Record", "سجل استهلاك الموظفين")}
              </h1>
              <Badge variant="outline" className="border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400">
                {t("Draft", "مسودة")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Inventory Manager records authorized daily employee consumption from inventory.", "يسجل مدير المخزون الاستهلاك اليومي المعتمد للموظفين من المخزون.")}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href="/dashboard/inventory">
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            {t("Cancel", "إلغاء")}
          </a>
        </Button>
      </div>

      {submitted && (
        <Alert className="border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{t("Submitted for GM Approval", "تم الإرسال لاعتماد المدير العام")}</AlertTitle>
          <AlertDescription>{t("The employee consumption record is awaiting General Manager approval.", "سجل استهلاك الموظفين بانتظار اعتماد المدير العام.")}</AlertDescription>
        </Alert>
      )}

      {draftSaved && (
        <Alert className="border-blue-500/30 bg-blue-500/[0.06] text-blue-800 dark:text-blue-300">
          <Save className="size-4" />
          <AlertTitle>{t("Draft saved", "تم حفظ المسودة")}</AlertTitle>
          <AlertDescription>{t("You can return and submit it for approval later.", "يمكنك العودة وإرسالها للاعتماد لاحقا.")}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <ClipboardList className="size-4 text-muted-foreground" />
            {t("Top Summary", "الملخص العلوي")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <Label className="text-xs text-muted-foreground">{t("Date", "التاريخ")}</Label>
              <div className="mt-2">
                <DatePicker value={recordDate} onChange={setRecordDate} placeholder={t("Select date", "اختر التاريخ")} dir={isRtl ? "rtl" : "ltr"} />
              </div>
            </div>
            <SummaryItem label={t("Status", "الحالة")} value={t("Draft", "مسودة")} />
            <SummaryItem label={t("Submitted by", "تم الإرسال بواسطة")} value={t("Inventory Manager", "مدير المخزون")} />
            <SummaryItem label={t("Approval required", "الاعتماد مطلوب من")} value={t("General Manager", "المدير العام")} />
            <SummaryItem label={t("Classification", "التصنيف")} value="EMPLOYEE_CONSUMPTION" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                    <UserMinus className="size-4 text-muted-foreground" />
                    {t("Consumption Form", "نموذج الاستهلاك")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t("Add employee/group, SKU, quantity in grams, and notes.", "أضف الموظف/المجموعة والصنف والكمية بالجرام والملاحظات.")}
                  </CardDescription>
                </div>
                <Button size="sm" className="gap-1.5" onClick={addLine}>
                  <Plus className="size-3.5" />
                  {t("Add line", "إضافة سطر")}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {lines.map((line, index) => (
                <div key={line.id} className="rounded-md border border-border bg-muted/20 p-3">
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_160px_1fr_auto]">
                    <div className="space-y-1.5">
                      <Label className="text-xs">{t("Employee or employee group", "الموظف أو مجموعة الموظفين")}</Label>
                      <Select value={line.employeeGroup} onValueChange={(value) => updateLine(line.id, { employeeGroup: value })}>
                        <SelectTrigger className="w-full bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {employees.map((employee) => (
                            <SelectItem key={employee} value={employee}>
                              {employee}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">{t("SKU", "الصنف")}</Label>
                      <Select value={line.skuId} onValueChange={(value) => updateLine(line.id, { skuId: value })}>
                        <SelectTrigger className="w-full bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {skuOptions.map((sku) => (
                            <SelectItem key={sku.id} value={sku.id}>
                              {sku.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">{t("Quantity in grams", "الكمية بالجرام")}</Label>
                      <Input type="number" min="0" step="1" value={line.quantityGrams} onChange={(event) => updateLine(line.id, { quantityGrams: event.target.value })} className="bg-background font-mono" dir="ltr" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">{t("Notes / reason", "ملاحظات / السبب")}</Label>
                      <Textarea value={line.notes} onChange={(event) => updateLine(line.id, { notes: event.target.value })} className="min-h-9 resize-none bg-background" />
                    </div>
                    <div className="flex items-end">
                      <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" disabled={lines.length === 1} onClick={() => removeLine(line.id)} aria-label={t("Remove line", "حذف السطر")}>
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t("Line", "سطر")} {index + 1}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageSearch className="size-4 text-muted-foreground" />
                {t("Line Table", "جدول الأسطر")}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-44 ps-4">{t("Employee / group", "الموظف / المجموعة")}</TableHead>
                      <TableHead className="min-w-44">{t("SKU", "الصنف")}</TableHead>
                      <TableHead className="min-w-36">{t("Quantity in grams", "الكمية بالجرام")}</TableHead>
                      <TableHead className="min-w-44">{t("Classification", "التصنيف")}</TableHead>
                      <TableHead className="min-w-40">{t("Stock availability", "توفر المخزون")}</TableHead>
                      <TableHead className="min-w-36">{t("Estimated WAC cost", "تكلفة WAC التقديرية")}</TableHead>
                      <TableHead className="min-w-40">{t("Validation status", "حالة التحقق")}</TableHead>
                      <TableHead className="sticky end-0 z-20 w-16 bg-card pe-4 text-end shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">{t("Remove", "حذف")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lineDetails.map(({ line, sku, quantity, estimatedCost, errors }) => (
                      <TableRow key={line.id}>
                        <TableCell className="ps-4">{line.employeeGroup}</TableCell>
                        <TableCell>{sku.name}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{Number.isFinite(quantity) ? formatGrams(quantity) : "-"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="h-5 border-blue-500/30 bg-blue-500/10 text-[10px] text-blue-700 dark:text-blue-400">
                            EMPLOYEE_CONSUMPTION
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(sku.availableUnexpiredGrams)}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{formatMoney(estimatedCost)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("h-5 text-[10px]", errors.length ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400" : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400")}>
                            {statusLabel(errors)}
                          </Badge>
                        </TableCell>
                        <TableCell className="sticky end-0 z-10 bg-card pe-4 text-end shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" disabled={lines.length === 1} onClick={() => removeLine(line.id)} aria-label={t("Remove line", "حذف السطر")}>
                            <Trash2 className="size-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ClipboardList className="size-4 text-muted-foreground" />
                {t("System Preview", "معاينة النظام")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SummaryItem label={t("Total quantity", "إجمالي الكمية")} value={formatGrams(totalQuantity)} />
                <SummaryItem label={t("Total estimated cost", "إجمالي التكلفة التقديرية")} value={formatMoney(totalEstimatedCost)} />
                <SummaryItem label={t("FEFO deduction preview", "معاينة خصم FEFO")} value={lineDetails.map((item) => item.sku.fefoBatch).join(", ")} />
                <SummaryItem label={t("TransferVoucher preview", "معاينة سند التحويل")} value={`EC-TV-${recordDate.replaceAll("-", "")}-DRAFT`} />
              </div>
              <Alert className="border-blue-500/30 bg-blue-500/[0.06] text-blue-800 dark:text-blue-300">
                <PackageSearch className="size-4" />
                <AlertTitle>{t("Expired batches skipped by FEFO", "تم تخطي الدفعات المنتهية بواسطة FEFO")}</AlertTitle>
                <AlertDescription>
                  {t(`${expiredSkippedCount} expired batch(es) skipped before deduction.`, `تم تخطي ${expiredSkippedCount} دفعة منتهية قبل الخصم.`)}
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="xl:sticky xl:top-20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ShieldCheck className="size-4 text-muted-foreground" />
                {t("Validation States", "حالات التحقق")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <ValidationItem label={t("SKU must allow EMPLOYEE_CONSUMPTION", "يجب أن يسمح الصنف باستهلاك الموظفين")} ok={lineDetails.every((item) => item.sku.allowsEmployeeConsumption)} detail={t("Only authorized employee consumption SKUs can be submitted.", "يمكن إرسال الأصناف المصرح بها لاستهلاك الموظفين فقط.")} />
              <ValidationItem label={t("Quantity must be in grams", "يجب أن تكون الكمية بالجرام")} ok={lineDetails.every((item) => Number.isInteger(item.quantity))} detail={t("All quantities are recorded as integer grams.", "كل الكميات تسجل كجرامات صحيحة.")} />
              <ValidationItem label={t("Quantity must be greater than zero", "يجب أن تكون الكمية أكبر من صفر")} ok={lineDetails.every((item) => Number.isFinite(item.quantity) && item.quantity > 0)} detail={t("Zero and negative consumption lines are blocked.", "يتم منع أسطر الاستهلاك الصفرية والسالبة.")} />
              <ValidationItem label={t("Enough unexpired stock must be available", "يجب توفر مخزون غير منتهي كاف")} ok={lineDetails.every((item) => item.quantity <= item.sku.availableUnexpiredGrams)} detail={t("FEFO only considers unexpired stock.", "FEFO يعتمد على المخزون غير المنتهي فقط.")} />
              <ValidationItem label={t("Expired batches skipped by FEFO", "تم تخطي الدفعات المنتهية بواسطة FEFO")} ok detail={t("Expired batches are excluded from deductions.", "يتم استبعاد الدفعات المنتهية من الخصم.")} />
              <ValidationItem label={t("No negative stock", "لا يوجد مخزون سالب")} ok={lineDetails.every((item) => item.sku.availableUnexpiredGrams - item.quantity >= 0)} detail={t("The preview blocks deductions that would create negative stock.", "المعاينة تمنع أي خصم يؤدي إلى مخزون سالب.")} />

              <Separator className="my-3" />

              {hasErrors && (
                <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
                  <AlertCircle className="size-4" />
                  <AlertTitle>{t("Record has validation errors", "السجل يحتوي على أخطاء تحقق")}</AlertTitle>
                  <AlertDescription>{t("Fix invalid lines before submitting for approval.", "عالج الأسطر غير الصالحة قبل الإرسال للاعتماد.")}</AlertDescription>
                </Alert>
              )}

              <Button className="w-full gap-1.5" disabled={hasErrors} onClick={submitForApproval}>
                <Send className="size-3.5" />
                {t("Submit for GM Approval", "إرسال لاعتماد المدير العام")}
              </Button>
              <Button variant="outline" className="w-full gap-1.5" onClick={() => setDraftSaved(true)}>
                <Save className="size-3.5" />
                {t("Save Draft", "حفظ المسودة")}
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href="/dashboard/inventory">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Cancel", "إلغاء")}
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
