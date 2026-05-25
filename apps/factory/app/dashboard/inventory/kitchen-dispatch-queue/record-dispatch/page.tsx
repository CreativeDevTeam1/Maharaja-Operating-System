"use client"

import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  PackageCheck,
  PackageSearch,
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

type RequestStatus = "APPROVED" | "PARTIALLY_FULFILLED" | "CANCELLED" | "FULFILLED" | "REJECTED" | "DISCREPANCY_TERMINAL"

type DispatchRequest = {
  requestId: string
  kitchenName: string
  requestStatus: RequestStatus
  approvedQuantityGrams: number
  alreadyDispatchedGrams: number
  requester: string
  classification: string
  sku: string
  transferVoucherReference: string | null
  deliveryLedgerReference: string
  perishable: boolean
}

type FefoBatch = {
  id: string
  expiryDate: string
  availableQuantityGrams: number
  expired: boolean
}

type DispatchResult = {
  dispatchStatus: "DISPATCHED"
  requestId: string
  kitchen: string
  sku: string
  dispatchedQuantityGrams: number
  dispatchedBy: string
  dispatchedAt: string
  remainingBalance: number
  deliveryLedger: {
    approvedQuantity: number
    cumulativeDispatched: number
    cumulativeReceived: number
    remainingBalance: number
    lastUpdatedTime: string
    currentRequestStatus: "APPROVED" | "PARTIALLY_FULFILLED" | "FULFILLED"
  }
  systemRecords: {
    kitchenDeliveryRecord: string
    deliveryLedgerUpdate: string
    requestStatusUpdate: string
    realtimeNotification: string
  }
  warnings: {
    partialDispatch: boolean
    escalation48h: boolean
  }
}

const request: DispatchRequest = {
  requestId: "KR-2031",
  kitchenName: "Spices Kitchen",
  requestStatus: "PARTIALLY_FULFILLED",
  approvedQuantityGrams: 900,
  alreadyDispatchedGrams: 320,
  requester: "Spice Prep",
  classification: "Spices",
  sku: "Saffron Strands",
  transferVoucherReference: "TV-1828",
  deliveryLedgerReference: "DL-2208",
  perishable: false,
}

const batches: FefoBatch[] = [
  { id: "B-1190", expiryDate: "2027-01-18", availableQuantityGrams: 410, expired: false },
  { id: "B-1184", expiryDate: "2027-04-02", availableQuantityGrams: 380, expired: false },
  { id: "B-1101", expiryDate: "2026-02-10", availableQuantityGrams: 50, expired: true },
]

const invalidDispatchStates: RequestStatus[] = [
  "CANCELLED",
  "FULFILLED",
  "REJECTED",
  "DISCREPANCY_TERMINAL",
]

function formatGrams(value: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} g`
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
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div
        className={cn(
          "mt-2 text-sm font-semibold text-foreground",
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

function ValidationItem({
  label,
  ok,
  detail,
}: {
  label: string
  ok: boolean
  detail: string
}) {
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

export default function RecordKitchenDispatchPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const remainingQuantity = request.approvedQuantityGrams - request.alreadyDispatchedGrams
  const availableBatches = batches.filter((batch) => !batch.expired)

  const [selectedBatchId, setSelectedBatchId] = React.useState(availableBatches[0]?.id ?? "")
  const [dispatchedQuantity, setDispatchedQuantity] = React.useState(String(remainingQuantity))
  const [handoffNotes, setHandoffNotes] = React.useState("")
  const [dispatchDate, setDispatchDate] = React.useState(formatDateValue(new Date()))
  const [dispatchTime, setDispatchTime] = React.useState(
    new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
  )
  const [attachment, setAttachment] = React.useState<File | null>(null)
  const [confirmed, setConfirmed] = React.useState(false)

  const selectedBatch = batches.find((batch) => batch.id === selectedBatchId)
  const dispatchQty = Number(dispatchedQuantity)
  const invalidState = invalidDispatchStates.includes(request.requestStatus)
  const overRemaining = Number.isFinite(dispatchQty) && dispatchQty > remainingQuantity
  const zeroOrNegative = !Number.isFinite(dispatchQty) || dispatchQty <= 0
  const overBatch = selectedBatch ? dispatchQty > selectedBatch.availableQuantityGrams : true
  const willBePartial = Number.isFinite(dispatchQty) && dispatchQty > 0 && dispatchQty < remainingQuantity
  const canConfirm = !invalidState && !overRemaining && !zeroOrNegative && !overBatch && !!selectedBatch
  const idempotencyReference = React.useMemo(() => `IDEMP-${request.requestId}-${Date.now().toString().slice(-6)}`, [])

  function confirmDispatch() {
    if (!canConfirm) return

    const remainingAfterDispatch = Math.max(remainingQuantity - dispatchQty, 0)
    const currentRequestStatus =
      remainingAfterDispatch === 0
        ? "FULFILLED"
        : request.requestStatus === "PARTIALLY_FULFILLED" || dispatchQty < remainingQuantity
          ? "PARTIALLY_FULFILLED"
          : "APPROVED"
    const timestamp = `${dispatchDate} ${dispatchTime}`
    const result: DispatchResult = {
      dispatchStatus: "DISPATCHED",
      requestId: request.requestId,
      kitchen: request.kitchenName,
      sku: request.sku,
      dispatchedQuantityGrams: dispatchQty,
      dispatchedBy: "Khalifa",
      dispatchedAt: timestamp,
      remainingBalance: remainingAfterDispatch,
      deliveryLedger: {
        approvedQuantity: request.approvedQuantityGrams,
        cumulativeDispatched: request.alreadyDispatchedGrams + dispatchQty,
        cumulativeReceived: request.alreadyDispatchedGrams,
        remainingBalance: remainingAfterDispatch,
        lastUpdatedTime: timestamp,
        currentRequestStatus,
      },
      systemRecords: {
        kitchenDeliveryRecord: `KD-${request.requestId}-${Date.now().toString().slice(-5)}`,
        deliveryLedgerUpdate: request.deliveryLedgerReference,
        requestStatusUpdate: currentRequestStatus,
        realtimeNotification: "Sent to Kitchen Manager",
      },
      warnings: {
        partialDispatch: dispatchQty < remainingQuantity,
        escalation48h: dispatchQty < remainingQuantity && request.requestStatus === "PARTIALLY_FULFILLED",
      },
    }

    sessionStorage.setItem("maharaja_last_kitchen_dispatch", JSON.stringify(result))
    setConfirmed(true)
    window.location.href = "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result"
  }

  function statusLabel(status: RequestStatus) {
    const labels: Record<RequestStatus, string> = {
      APPROVED: t("APPROVED", "معتمد"),
      PARTIALLY_FULFILLED: t("PARTIALLY_FULFILLED", "منفذ جزئيا"),
      CANCELLED: t("CANCELLED", "ملغي"),
      FULFILLED: t("FULFILLED", "مكتمل"),
      REJECTED: t("REJECTED", "مرفوض"),
      DISCREPANCY_TERMINAL: t("DISCREPANCY_TERMINAL", "مغلق بسبب اختلاف"),
    }

    return labels[status]
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Truck className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Record Kitchen Dispatch", "تسجيل صرف للمطبخ")}
              </h1>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                {request.requestId}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Confirm the physical warehouse dispatch from Main Inventory.", "تأكيد الصرف الفعلي من المخزن الرئيسي.")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/kitchen-dispatch-queue">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Cancel", "إلغاء")}
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={`#${request.deliveryLedgerReference}`}>
              <BookOpen className="size-3.5" />
              {t("View Delivery Ledger", "عرض دفتر التسليم")}
            </a>
          </Button>
        </div>
      </div>

      {willBePartial && (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("Partial dispatch warning", "تحذير صرف جزئي")}</AlertTitle>
          <AlertDescription>
            {t("The entered dispatched quantity is less than the remaining balance.", "كمية الصرف المدخلة أقل من الرصيد المتبقي.")}
          </AlertDescription>
        </Alert>
      )}

      {confirmed && (
        <Alert className="border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{t("Dispatch confirmed", "تم تأكيد الصرف")}</AlertTitle>
          <AlertDescription>
            {t("Delivery ledger and transfer voucher references are ready for review.", "مراجع دفتر التسليم وسند التحويل جاهزة للمراجعة.")}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <ClipboardCheck className="size-4 text-muted-foreground" />
            {t("Request Summary", "ملخص الطلب")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Top-level request state before dispatch confirmation.", "حالة الطلب الأساسية قبل تأكيد الصرف.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryItem label={t("Request ID", "رقم الطلب")} value={request.requestId} />
            <SummaryItem label={t("Kitchen name", "اسم المطبخ")} value={request.kitchenName} />
            <SummaryItem label={t("Request status", "حالة الطلب")} value={statusLabel(request.requestStatus)} tone={request.requestStatus === "PARTIALLY_FULFILLED" ? "warning" : "success"} />
            <SummaryItem label={t("Approved quantity", "الكمية المعتمدة")} value={formatGrams(request.approvedQuantityGrams)} />
            <SummaryItem label={t("Remaining balance", "الرصيد المتبقي")} value={formatGrams(remainingQuantity)} tone="info" />
            <SummaryItem label={t("Requester", "مقدم الطلب")} value={request.requester} />
            <SummaryItem label={t("Classification", "التصنيف")} value={request.classification} />
            <SummaryItem label={t("TransferVoucher reference", "مرجع سند التحويل")} value={request.transferVoucherReference ?? t("Not generated yet", "لم يتم إنشاؤه بعد")} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageCheck className="size-4 text-muted-foreground" />
                {t("Dispatch Form", "نموذج الصرف")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Record quantity, handoff notes, timestamp, and optional evidence.", "سجل الكمية وملاحظات التسليم والوقت والمرفق الاختياري.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("SKU", "الصنف")}</Label>
                  <Select value={request.sku} disabled>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={request.sku}>{request.sku}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Approved quantity in grams", "الكمية المعتمدة بالجرام")}</Label>
                  <Input value={request.approvedQuantityGrams} readOnly className="font-mono" dir="ltr" />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Remaining quantity in grams", "الكمية المتبقية بالجرام")}</Label>
                  <Input value={remainingQuantity} readOnly className="font-mono" dir="ltr" />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")}</Label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={dispatchedQuantity}
                    onChange={(event) => setDispatchedQuantity(event.target.value)}
                    className="font-mono"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatch date", "تاريخ الصرف")}</Label>
                  <DatePicker
                    value={dispatchDate}
                    onChange={setDispatchDate}
                    placeholder={t("Select dispatch date", "اختر تاريخ الصرف")}
                    dir={isRtl ? "rtl" : "ltr"}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Dispatch time", "وقت الصرف")}</Label>
                  <Input
                    value={dispatchTime}
                    onChange={(event) => setDispatchTime(event.target.value)}
                    placeholder="HH:mm"
                    className="font-mono"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{t("Package / handoff notes", "ملاحظات التغليف / التسليم")}</Label>
                <Textarea
                  value={handoffNotes}
                  onChange={(event) => setHandoffNotes(event.target.value)}
                  placeholder={t("Add package count, receiver name, or handoff condition", "أضف عدد العبوات أو اسم المستلم أو حالة التسليم")}
                  className="min-h-24 resize-none"
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Optional attachment/evidence", "مرفق / إثبات اختياري")}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
                    />
                    <FileUp className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                  {attachment && (
                    <p className="text-xs text-muted-foreground">
                      {attachment.name} - {Math.ceil(attachment.size / 1024)} KB
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Idempotency reference", "مرجع منع التكرار")}</Label>
                  <Input value={idempotencyReference} readOnly className="font-mono" dir="ltr" />
                  <p className="text-xs text-muted-foreground">
                    {t("Handled by system when Confirm Dispatch is submitted.", "يتولى النظام التعامل معه عند تأكيد الصرف.")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageSearch className="size-4 text-muted-foreground" />
                {t("FEFO Guidance", "إرشادات FEFO")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Expired batches are excluded before dispatch. Non-perishable items may use FIFO fallback.", "يتم استبعاد الدفعات المنتهية قبل الصرف. يمكن استخدام FIFO للأصناف غير القابلة للتلف.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Selected batch", "الدفعة المختارة")}</Label>
                  <Select value={selectedBatchId} onValueChange={setSelectedBatchId}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableBatches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.id} / {batch.expiryDate}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <SummaryItem label={t("Expiry date", "تاريخ الصلاحية")} value={selectedBatch?.expiryDate ?? "-"} />
                <SummaryItem label={t("Available quantity", "الكمية المتاحة")} value={selectedBatch ? formatGrams(selectedBatch.availableQuantityGrams) : "-"} />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-md border border-green-500/20 bg-green-500/[0.06] p-3">
                  <p className="text-sm font-medium text-green-800 dark:text-green-300">
                    {t("Expired batches excluded", "تم استبعاد الدفعات المنتهية")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t(`${batches.filter((batch) => batch.expired).length} expired batch excluded from selection.`, `تم استبعاد ${batches.filter((batch) => batch.expired).length} دفعة منتهية من الاختيار.`)}
                  </p>
                </div>
                <div className="rounded-md border border-blue-500/20 bg-blue-500/[0.06] p-3">
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                    {t("FIFO fallback note for non-perishable items", "ملاحظة FIFO للأصناف غير القابلة للتلف")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {request.perishable
                      ? t("Perishable item: FEFO is required.", "صنف قابل للتلف: يجب استخدام FEFO.")
                      : t("Non-perishable item: use FIFO if expiry is not operationally relevant.", "صنف غير قابل للتلف: استخدم FIFO إذا لم تكن الصلاحية مؤثرة تشغيليا.")}
                  </p>
                </div>
              </div>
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
              <CardDescription className="text-xs">
                {t("System checks before dispatch confirmation.", "فحوصات النظام قبل تأكيد الصرف.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <ValidationItem
                label={t("Cannot dispatch more than remaining balance", "لا يمكن صرف أكثر من الرصيد المتبقي")}
                ok={!overRemaining}
                detail={overRemaining ? t("Dispatched quantity exceeds remaining balance.", "كمية الصرف تتجاوز الرصيد المتبقي.") : t("Quantity is within remaining balance.", "الكمية ضمن الرصيد المتبقي.")}
              />
              <ValidationItem
                label={t("Cannot dispatch invalid request states", "لا يمكن صرف حالات طلب غير صالحة")}
                ok={!invalidState}
                detail={invalidState ? t("Request state blocks dispatch.", "حالة الطلب تمنع الصرف.") : t("Request state allows dispatch.", "حالة الطلب تسمح بالصرف.")}
              />
              <ValidationItem
                label={t("Cannot dispatch zero or negative quantity", "لا يمكن صرف كمية صفرية أو سالبة")}
                ok={!zeroOrNegative}
                detail={zeroOrNegative ? t("Enter a quantity greater than zero.", "أدخل كمية أكبر من صفر.") : t("Quantity is greater than zero.", "الكمية أكبر من صفر.")}
              />
              <ValidationItem
                label={t("Selected batch has available quantity", "الدفعة المختارة بها كمية متاحة")}
                ok={!overBatch}
                detail={overBatch ? t("Dispatched quantity exceeds selected batch availability.", "كمية الصرف تتجاوز المتاح في الدفعة المختارة.") : t("Selected batch can cover the dispatch.", "الدفعة المختارة تغطي الصرف.")}
              />

              <Separator className="my-3" />

              <Button className="w-full gap-1.5" disabled={!canConfirm} onClick={confirmDispatch}>
                <Save className="size-3.5" />
                {t("Confirm Dispatch", "تأكيد الصرف")}
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href="/dashboard/inventory/kitchen-dispatch-queue">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Cancel", "إلغاء")}
                </a>
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href={`#${request.deliveryLedgerReference}`}>
                  <BookOpen className="size-3.5" />
                  {t("View Delivery Ledger", "عرض دفتر التسليم")}
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
