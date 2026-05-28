"use client"

import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileUp,
  PackageCheck,
  PackageSearch,
  ReceiptText,
  Save,
  ShieldCheck,
  Truck,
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
  Textarea,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

type BranchLine = {
  branchRequestId: string
  branchName: string
  sku: string
  classification: "DIRECT_DISTRIBUTION"
  sourceLocation: "Main Inventory"
  gmApproved: boolean
  approvedQuantityGrams: number
  alreadyDispatchedGrams: number
  status: "GM_APPROVED" | "PARTIALLY_DISPATCHED"
  currentStockGrams: number
  currentWac: number
  transferVoucherReference: string
}

type Batch = {
  id: string
  expiryDate: string
  availableQuantityGrams: number
}

type BranchDispatchResult = {
  status: "DISPATCHED"
  branchRequestId: string
  branchName: string
  sku: string
  dispatchedQuantityGrams: number
  dispatchedBy: string
  dispatchedAt: string
  packageCourierNote: string
  packageCount: number
  branchConfirmationStatus: "Waiting confirmation"
  receivedQuantityGrams: number | null
  discrepancyQuantityGrams: number | null
  deliveryStatus: "In transit" | "Waiting confirmation"
  lastUpdatedTime: string
  systemRecords: {
    branchDeliveryRecord: string
    requestLineStatus: "PARTIALLY_DISPATCHED" | "DISPATCHED"
    transferVoucherLinked: string
    realtimeTrackingUpdate: string
  }
  warnings: {
    waitingBranchConfirmation: boolean
    partialDispatch: boolean
    mismatchDiscrepancy: boolean
  }
}

const branchLine: BranchLine = {
  branchRequestId: "BR-1816",
  branchName: "Riyadh Olaya",
  sku: "Premium Spice Box",
  classification: "DIRECT_DISTRIBUTION",
  sourceLocation: "Main Inventory",
  gmApproved: true,
  approvedQuantityGrams: 36000,
  alreadyDispatchedGrams: 24000,
  status: "PARTIALLY_DISPATCHED",
  currentStockGrams: 184000,
  currentWac: 0.142,
  transferVoucherReference: "TV-1841",
}

const batches: Batch[] = [
  { id: "B-DD-4401", expiryDate: "2026-08-12", availableQuantityGrams: 18000 },
  { id: "B-DD-4470", expiryDate: "2026-10-04", availableQuantityGrams: 42000 },
]

function formatGrams(value: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} g`
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: 3,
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

function SummaryItem({
  label,
  value,
  tone = "default",
}: {
  label: string
  value: React.ReactNode
  tone?: "default" | "success" | "warning" | "info"
}) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div
        className={cn(
          "mt-2 break-words text-sm font-semibold text-foreground",
          tone === "success" && "text-green-700 dark:text-green-400",
          tone === "warning" && "text-yellow-700 dark:text-yellow-400",
          tone === "info" && "text-blue-700 dark:text-blue-400",
        )}
      >
        {value}
      </div>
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

export default function RecordBranchDispatchPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const remainingQuantity = branchLine.approvedQuantityGrams - branchLine.alreadyDispatchedGrams
  const [selectedBatchId, setSelectedBatchId] = React.useState(batches[0].id)
  const [dispatchQuantity, setDispatchQuantity] = React.useState(String(remainingQuantity))
  const [packageCount, setPackageCount] = React.useState("4")
  const [handoffNote, setHandoffNote] = React.useState("Courier: internal fleet / handoff to branch receiver")
  const [dispatchDate, setDispatchDate] = React.useState(formatDateValue(new Date()))
  const [dispatchTime, setDispatchTime] = React.useState(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }))
  const [attachment, setAttachment] = React.useState<File | null>(null)

  const selectedBatch = batches.find((batch) => batch.id === selectedBatchId)
  const qty = Number(dispatchQuantity)
  const packages = Number(packageCount)
  const overRemaining = Number.isFinite(qty) && qty > remainingQuantity
  const zeroOrNegative = !Number.isFinite(qty) || qty <= 0
  const notGmApproved = !branchLine.gmApproved
  const wrongSource = branchLine.sourceLocation !== "Main Inventory"
  const overBatch = selectedBatch ? qty > selectedBatch.availableQuantityGrams : true
  const canConfirm = !overRemaining && !zeroOrNegative && !notGmApproved && !wrongSource && !overBatch

  function confirmDispatch() {
    if (!canConfirm) return

    const remainingAfter = Math.max(remainingQuantity - qty, 0)
    const timestamp = `${dispatchDate} ${dispatchTime}`
    const result: BranchDispatchResult = {
      status: "DISPATCHED",
      branchRequestId: branchLine.branchRequestId,
      branchName: branchLine.branchName,
      sku: branchLine.sku,
      dispatchedQuantityGrams: qty,
      dispatchedBy: "Khalifa",
      dispatchedAt: timestamp,
      packageCourierNote: handoffNote || "-",
      packageCount: Number.isFinite(packages) ? packages : 0,
      branchConfirmationStatus: "Waiting confirmation",
      receivedQuantityGrams: null,
      discrepancyQuantityGrams: null,
      deliveryStatus: "Waiting confirmation",
      lastUpdatedTime: timestamp,
      systemRecords: {
        branchDeliveryRecord: `BD-${branchLine.branchRequestId}-${Date.now().toString().slice(-5)}`,
        requestLineStatus: remainingAfter > 0 ? "PARTIALLY_DISPATCHED" : "DISPATCHED",
        transferVoucherLinked: branchLine.transferVoucherReference,
        realtimeTrackingUpdate: "Sent to branch tracking channel",
      },
      warnings: {
        waitingBranchConfirmation: true,
        partialDispatch: remainingAfter > 0,
        mismatchDiscrepancy: false,
      },
    }

    sessionStorage.setItem("maharaja_last_branch_dispatch", JSON.stringify(result))
    window.location.href = "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result"
  }

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-hidden p-3 sm:space-y-5 sm:p-4 lg:p-6" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Truck className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Record Branch Dispatch", "تسجيل صرف الفرع")}
              </h1>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                DIRECT_DISTRIBUTION
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Record the physical dispatch of direct-distribution goods from Main Inventory to a branch.", "تسجيل الصرف الفعلي لبضائع التوزيع المباشر من المخزن الرئيسي إلى الفرع.")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/branch-direct-distribution-queue">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Cancel", "إلغاء")}
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={`#${branchLine.transferVoucherReference}`}>
              <ReceiptText className="size-3.5" />
              {t("View TransferVoucher", "عرض سند التحويل")}
            </a>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <PackageCheck className="size-4 text-muted-foreground" />
            {t("Top Summary", "الملخص العلوي")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryItem label={t("Branch request ID", "رقم طلب الفرع")} value={branchLine.branchRequestId} />
            <SummaryItem label={t("Branch name", "اسم الفرع")} value={branchLine.branchName} />
            <SummaryItem label={t("SKU", "الصنف")} value={branchLine.sku} />
            <SummaryItem label={t("Classification", "التصنيف")} value="DIRECT_DISTRIBUTION" tone="info" />
            <SummaryItem label={t("Source location", "موقع المصدر")} value={branchLine.sourceLocation} />
            <SummaryItem label={t("Approved quantity in grams", "الكمية المعتمدة بالجرام")} value={formatGrams(branchLine.approvedQuantityGrams)} />
            <SummaryItem label={t("Already dispatched quantity", "الكمية المصروفة مسبقا")} value={formatGrams(branchLine.alreadyDispatchedGrams)} />
            <SummaryItem label={t("Remaining quantity", "الكمية المتبقية")} value={formatGrams(remainingQuantity)} tone="warning" />
            <SummaryItem label={t("Status", "الحالة")} value={branchLine.status} />
          </div>
        </CardContent>
      </Card>

      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Truck className="size-4 text-muted-foreground" />
                {t("Dispatch Form", "نموذج الصرف")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Enter dispatched quantity, package count, courier note, timestamp, and optional evidence.", "أدخل كمية الصرف وعدد العبوات وملاحظة التسليم والوقت والمرفق الاختياري.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")}</Label>
                  <Input type="number" min="0" step="1" value={dispatchQuantity} onChange={(event) => setDispatchQuantity(event.target.value)} className="font-mono" dir="ltr" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Package count", "عدد العبوات")}</Label>
                  <Input type="number" min="0" step="1" value={packageCount} onChange={(event) => setPackageCount(event.target.value)} className="font-mono" dir="ltr" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatch date", "تاريخ الصرف")}</Label>
                  <DatePicker value={dispatchDate} onChange={setDispatchDate} placeholder={t("Select dispatch date", "اختر تاريخ الصرف")} dir={isRtl ? "rtl" : "ltr"} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatch time", "وقت الصرف")}</Label>
                  <Input value={dispatchTime} onChange={(event) => setDispatchTime(event.target.value)} placeholder="HH:mm" className="font-mono" dir="ltr" />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label className="text-xs">{t("Optional attachment/evidence", "مرفق / إثبات اختياري")}</Label>
                  <div className="flex min-w-0 items-center gap-2">
                    <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} />
                    <FileUp className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                  {attachment && <p className="text-xs text-muted-foreground">{attachment.name} - {Math.ceil(attachment.size / 1024)} KB</p>}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t("Courier / handoff note", "ملاحظة شركة الشحن / التسليم")}</Label>
                <Textarea value={handoffNote} onChange={(event) => setHandoffNote(event.target.value)} className="min-h-24 resize-none" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageSearch className="size-4 text-muted-foreground" />
                {t("Stock and Cost Context", "سياق المخزون والتكلفة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <SummaryItem label={t("Current stock", "المخزون الحالي")} value={formatGrams(branchLine.currentStockGrams)} />
                <div className="space-y-1.5 rounded-md border border-border bg-muted/30 p-3">
                  <Label className="text-xs">{t("FEFO batch selection", "اختيار دفعة FEFO")}</Label>
                  <Select value={selectedBatchId} onValueChange={setSelectedBatchId}>
                    <SelectTrigger className="w-full bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {batches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.id} / {batch.expiryDate}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <SummaryItem label={t("Expiry date", "تاريخ الصلاحية")} value={selectedBatch?.expiryDate ?? "-"} />
                <SummaryItem label={t("Current WAC", "متوسط التكلفة الحالي")} value={formatMoney(branchLine.currentWac)} />
                <SummaryItem label={t("TransferVoucher reference", "مرجع سند التحويل")} value={branchLine.transferVoucherReference} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card className="xl:sticky xl:top-20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ShieldCheck className="size-4 text-muted-foreground" />
                {t("Validation States", "حالات التحقق")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <ValidationItem label={t("Cannot dispatch more than approved remaining quantity", "لا يمكن صرف أكثر من الكمية المتبقية المعتمدة")} ok={!overRemaining} detail={overRemaining ? t("Quantity exceeds approved remaining quantity.", "الكمية تتجاوز المتبقي المعتمد.") : t("Quantity is within the approved remaining amount.", "الكمية ضمن المتبقي المعتمد.")} />
              <ValidationItem label={t("Cannot dispatch if line is not GM-approved", "لا يمكن الصرف إذا لم يكن السطر معتمدا من المدير العام")} ok={!notGmApproved} detail={notGmApproved ? t("Line is not GM-approved.", "السطر غير معتمد من المدير العام.") : t("Line is GM-approved.", "السطر معتمد من المدير العام.")} />
              <ValidationItem label={t("Cannot dispatch if source is not Main Inventory", "لا يمكن الصرف إذا لم يكن المصدر هو المخزن الرئيسي")} ok={!wrongSource} detail={wrongSource ? t("Source location is not Main Inventory.", "موقع المصدر ليس المخزن الرئيسي.") : t("Source location is Main Inventory.", "موقع المصدر هو المخزن الرئيسي.")} />
              <ValidationItem label={t("Cannot dispatch zero or negative quantity", "لا يمكن صرف كمية صفرية أو سالبة")} ok={!zeroOrNegative} detail={zeroOrNegative ? t("Enter a quantity greater than zero.", "أدخل كمية أكبر من صفر.") : t("Quantity is greater than zero.", "الكمية أكبر من صفر.")} />
              <ValidationItem label={t("Selected batch can cover dispatch", "الدفعة المختارة تغطي الصرف")} ok={!overBatch} detail={overBatch ? t("Quantity exceeds selected batch availability.", "الكمية تتجاوز المتاح في الدفعة المختارة.") : t("Batch has sufficient quantity.", "الدفعة بها كمية كافية.")} />

              <Separator className="my-3" />

              {overRemaining && (
                <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
                  <AlertCircle className="size-4" />
                  <AlertTitle>{t("Dispatch blocked", "تم منع الصرف")}</AlertTitle>
                  <AlertDescription>{t("Resolve validation errors before confirming dispatch.", "عالج أخطاء التحقق قبل تأكيد الصرف.")}</AlertDescription>
                </Alert>
              )}

              <Button className="w-full gap-1.5" disabled={!canConfirm} onClick={confirmDispatch}>
                <Save className="size-3.5" />
                {t("Confirm Dispatch", "تأكيد الصرف")}
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href="/dashboard/inventory/branch-direct-distribution-queue">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Cancel", "إلغاء")}
                </a>
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href={`#${branchLine.transferVoucherReference}`}>
                  <ReceiptText className="size-3.5" />
                  {t("View TransferVoucher", "عرض سند التحويل")}
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
