"use client"

import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  ClipboardList,
  FileUp,
  PackageSearch,
  ReceiptText,
  Save,
  ShieldCheck,
  SlidersHorizontal,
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
  Textarea,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

type ReasonCode = "SPOILAGE" | "COUNT_VARIANCE" | "EXPIRY" | "OTHER"
type ReturnedReasonCode = ReasonCode | "THEFT"

type SkuOption = {
  id: string
  name: string
  currentWac: number
  batches: Array<{
    id: string
    remainingGrams: number
    location: "Main Inventory" | "Branch"
    batchCost: number
  }>
}

const skuOptions: SkuOption[] = [
  {
    id: "sku-cream",
    name: "Heavy Cream",
    currentWac: 0.096,
    batches: [
      { id: "IB-CR-3398", remainingGrams: 18000, location: "Main Inventory", batchCost: 0.094 },
      { id: "IB-CR-3412", remainingGrams: 26000, location: "Main Inventory", batchCost: 0.098 },
    ],
  },
  {
    id: "sku-cheese",
    name: "Cream Cheese",
    currentWac: 0.128,
    batches: [
      { id: "IB-CC-3318", remainingGrams: 9000, location: "Main Inventory", batchCost: 0.131 },
      { id: "IB-CC-3321", remainingGrams: 14000, location: "Branch", batchCost: 0.126 },
    ],
  },
  {
    id: "sku-vanilla",
    name: "Vanilla Extract",
    currentWac: 0.42,
    batches: [
      { id: "IB-VN-1022", remainingGrams: 2300, location: "Main Inventory", batchCost: 0.44 },
    ],
  },
]

const reasonCodes: ReasonCode[] = ["SPOILAGE", "COUNT_VARIANCE", "EXPIRY", "OTHER"]

function formatGrams(value: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(Number.isFinite(value) ? value : 0))} g`
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0)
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

export default function InventoryAdjustmentPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [skuId, setSkuId] = React.useState(skuOptions[0].id)
  const [batchId, setBatchId] = React.useState(skuOptions[0].batches[0].id)
  const [quantityGrams, setQuantityGrams] = React.useState("1200")
  const [reasonCode, setReasonCode] = React.useState<ReturnedReasonCode>("SPOILAGE")
  const [evidenceName, setEvidenceName] = React.useState("")
  const [notes, setNotes] = React.useState("")
  const [submitted, setSubmitted] = React.useState(false)

  const selectedSku = skuOptions.find((sku) => sku.id === skuId) ?? skuOptions[0]
  const selectedBatch = selectedSku.batches.find((batch) => batch.id === batchId)
  const quantity = Number(quantityGrams)
  const batchExists = !batchId || Boolean(selectedBatch)
  const locationOwnsStock = !selectedBatch || selectedBatch.location === "Main Inventory"
  const remainingQuantity = selectedBatch?.remainingGrams ?? selectedSku.batches
    .filter((batch) => batch.location === "Main Inventory")
    .reduce((sum, batch) => sum + batch.remainingGrams, 0)
  const quantityValid = Number.isFinite(quantity) && quantity > 0
  const quantityWithinRemaining = quantityValid && quantity <= remainingQuantity
  const evidenceAttached = evidenceName.length > 0
  const reasonAllowed = reasonCodes.includes(reasonCode as ReasonCode)
  const theftBlocked = reasonCode === "THEFT"
  const unitCost = selectedBatch?.batchCost ?? selectedSku.currentWac
  const estimatedCostImpact = quantityValid ? quantity * unitCost : 0
  const hasErrors = !batchExists || !locationOwnsStock || !quantityWithinRemaining || !evidenceAttached || !reasonAllowed

  React.useEffect(() => {
    const nextSku = skuOptions.find((sku) => sku.id === skuId) ?? skuOptions[0]
    const firstMainBatch = nextSku.batches.find((batch) => batch.location === "Main Inventory") ?? nextSku.batches[0]
    setBatchId(firstMainBatch?.id ?? "")
  }, [skuId])

  function submitAdjustment() {
    const submittedAt = new Date()
    const payload = {
      adjustmentId: `ADJ-${submittedAt.getFullYear()}${String(submittedAt.getMonth() + 1).padStart(2, "0")}${String(submittedAt.getDate()).padStart(2, "0")}-${String(submittedAt.getTime()).slice(-5)}`,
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
      location: "Main Inventory",
      sku: selectedSku.name,
      batchId: selectedBatch?.id ?? null,
      quantityGrams: quantity,
      reasonCode,
      evidenceAttachment: evidenceName,
      notes: notes || "Inventory Manager stock adjustment submitted for GM review",
      currentWac: selectedSku.currentWac,
      batchCost: selectedBatch?.batchCost ?? null,
      estimatedCostImpact,
      stockMovementType: "ADJUSTMENT",
      transferVoucherId: `ADJ-TV-${selectedSku.id.toUpperCase()}-PENDING`,
      financialPushStatus: "Not triggered until approval",
      auditLogId: null,
    }

    sessionStorage.setItem("maharaja_last_inventory_adjustment", JSON.stringify(payload))
    setSubmitted(true)
    window.location.href = "/dashboard/inventory/inventory-adjustment/approval-status"
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-yellow-500/10 ring-1 ring-yellow-500/20">
            <SlidersHorizontal className="size-5 text-yellow-700 dark:text-yellow-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Inventory Adjustment", "تسوية المخزون")}
              </h1>
              <Badge variant="outline" className="border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400">
                {t("Draft", "مسودة")}
              </Badge>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                {t("Main Inventory", "المخزون الرئيسي")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Record non-theft stock adjustments for spoilage, count variance, expiry, or other approved reasons.", "تسجيل تسويات المخزون غير المتعلقة بالسرقة للتلف أو انحراف الجرد أو انتهاء الصلاحية أو أسباب معتمدة أخرى.")}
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

      {submitted && !hasErrors && (
        <Alert className="border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{t("Submitted for GM Approval", "تم الإرسال لاعتماد المدير العام")}</AlertTitle>
          <AlertDescription>
            {t("The adjustment draft is locked for General Manager review. Idempotency and duplicate submission protection are handled by the system.", "تم قفل مسودة التسوية لمراجعة المدير العام. يتعامل النظام مع منع التكرار وحماية إعادة الإرسال.")}
          </AlertDescription>
        </Alert>
      )}

      {theftBlocked && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("THEFT is restricted to General Manager", "THEFT مخصص للمدير العام فقط")}</AlertTitle>
          <AlertDescription>
            {t("Inventory Manager cannot submit theft adjustments. Use a General Manager controlled workflow.", "لا يمكن لمدير المخزون إرسال تسويات سرقة. استخدم سير عمل يتحكم به المدير العام.")}
          </AlertDescription>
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryItem label={t("Page title", "عنوان الصفحة")} value={t("Inventory Adjustment", "تسوية المخزون")} />
            <SummaryItem label={t("Location", "الموقع")} value={t("Main Inventory", "المخزون الرئيسي")} />
            <SummaryItem label={t("Status", "الحالة")} value={t("Draft", "مسودة")} />
            <SummaryItem label={t("Approval required", "الاعتماد مطلوب من")} value={t("General Manager", "المدير العام")} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <SlidersHorizontal className="size-4 text-muted-foreground" />
                {t("Adjustment Form", "نموذج التسوية")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("THEFT is intentionally not available for Inventory Manager.", "خيار THEFT غير متاح عمدا لمدير المخزون.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">{t("SKU", "الصنف")}</Label>
                  <Select value={skuId} onValueChange={setSkuId}>
                    <SelectTrigger className="w-full">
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
                  <Label className="text-xs">{t("Batch, optional but preferred", "الدفعة، اختيارية ولكن مفضلة")}</Label>
                  <Select value={batchId || "none"} onValueChange={(value) => setBatchId(value === "none" ? "" : value)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("No batch selected", "بدون دفعة محددة")}</SelectItem>
                      {selectedSku.batches.map((batch) => (
                        <SelectItem key={batch.id} value={batch.id}>
                          {batch.id} - {formatGrams(batch.remainingGrams)} - {batch.location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Quantity in grams", "الكمية بالجرام")}</Label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={quantityGrams}
                    onChange={(event) => setQuantityGrams(event.target.value)}
                    className="font-mono"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Reason code", "كود السبب")}</Label>
                  <Select value={reasonCode} onValueChange={(value) => setReasonCode(value as ReturnedReasonCode)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {reasonCodes.map((reason) => (
                        <SelectItem key={reason} value={reason}>
                          {reason}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Evidence upload", "رفع الدليل")}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      onChange={(event) => setEvidenceName(event.target.files?.[0]?.name ?? "")}
                      className="cursor-pointer"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {evidenceName || t("Evidence is required before submission.", "الدليل مطلوب قبل الإرسال.")}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{t("Idempotency", "منع التكرار")}</Label>
                  <div className="flex h-9 items-center rounded-md border border-border bg-muted/30 px-3 text-xs text-muted-foreground">
                    {t("Handled by system", "يتعامل معه النظام")}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{t("Notes", "ملاحظات")}</Label>
                <Textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder={t("Add spoilage, count, expiry, or other approved reason details.", "أضف تفاصيل التلف أو الجرد أو انتهاء الصلاحية أو السبب المعتمد الآخر.")}
                  className="min-h-24 resize-none"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Calculator className="size-4 text-muted-foreground" />
                {t("Cost Impact Preview", "معاينة أثر التكلفة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <SummaryItem label={t("Current WAC", "WAC الحالي")} value={formatMoney(selectedSku.currentWac)} />
                <SummaryItem label={t("Batch-specific cost", "تكلفة الدفعة المحددة")} value={selectedBatch ? formatMoney(selectedBatch.batchCost) : t("Using WAC", "استخدام WAC")} />
                <SummaryItem label={t("Quantity adjusted", "الكمية المعدلة")} value={quantityValid ? formatGrams(quantity) : "-"} />
                <SummaryItem label={t("Estimated cost impact", "أثر التكلفة التقديري")} value={formatMoney(estimatedCostImpact)} />
                <SummaryItem label={t("TransferVoucher preview", "معاينة سند التحويل")} value={`ADJ-TV-${selectedSku.id.toUpperCase()}-DRAFT`} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="xl:sticky xl:top-20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ShieldCheck className="size-4 text-muted-foreground" />
                {t("Validation Panel", "لوحة التحقق")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <ValidationItem label={t("Batch exists", "الدفعة موجودة")} ok={batchExists} detail={batchId ? selectedBatch?.id ?? t("Selected batch was not found.", "الدفعة المحددة غير موجودة.") : t("Batch is optional but preferred.", "الدفعة اختيارية ولكن مفضلة.")} />
              <ValidationItem label={t("Location owns stock", "الموقع يملك المخزون")} ok={locationOwnsStock} detail={selectedBatch ? `${selectedBatch.location} / ${formatGrams(selectedBatch.remainingGrams)}` : t("Using all Main Inventory stock for selected SKU.", "استخدام كل مخزون الموقع الرئيسي للصنف المحدد.")} />
              <ValidationItem label={t("Quantity does not exceed remaining quantity", "الكمية لا تتجاوز الكمية المتبقية")} ok={quantityWithinRemaining} detail={`${quantityValid ? formatGrams(quantity) : "-"} / ${formatGrams(remainingQuantity)}`} />
              <ValidationItem label={t("Evidence attached", "الدليل مرفق")} ok={evidenceAttached} detail={evidenceName || t("Attach photo, count sheet, expiry report, or approval evidence.", "أرفق صورة أو كشف جرد أو تقرير انتهاء صلاحية أو دليل اعتماد.")} />
              <ValidationItem label={t("Cost impact calculated", "تم حساب أثر التكلفة")} ok={Number.isFinite(estimatedCostImpact) && estimatedCostImpact > 0} detail={formatMoney(estimatedCostImpact)} />
              <ValidationItem label={t("Reason code allowed for role", "كود السبب مسموح للدور")} ok={reasonAllowed} detail={theftBlocked ? t("THEFT is restricted to General Manager.", "THEFT مخصص للمدير العام فقط.") : t("Reason code is allowed for Inventory Manager.", "كود السبب مسموح لمدير المخزون.")} />

              <Separator className="my-3" />

              {hasErrors && (
                <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
                  <AlertCircle className="size-4" />
                  <AlertTitle>{t("Adjustment has validation errors", "التسوية تحتوي على أخطاء تحقق")}</AlertTitle>
                  <AlertDescription>
                    {t("Resolve blocked validation states before submitting for General Manager approval.", "عالج حالات التحقق المحظورة قبل الإرسال لاعتماد المدير العام.")}
                  </AlertDescription>
                </Alert>
              )}

              <Button className="w-full gap-1.5" disabled={hasErrors} onClick={submitAdjustment}>
                <Save className="size-3.5" />
                {t("Submit for GM Approval", "إرسال لاعتماد المدير العام")}
              </Button>
              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href="/dashboard/inventory">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Cancel", "إلغاء")}
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ReceiptText className="size-4 text-muted-foreground" />
                {t("System Context", "سياق النظام")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2.5">
                <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{t("Selected stock", "المخزون المحدد")}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{selectedSku.name} - {selectedBatch?.id ?? t("No batch", "بدون دفعة")}</p>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2.5">
                <FileUp className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{t("Evidence", "الدليل")}</p>
                  <p className="mt-0.5 break-words text-xs text-muted-foreground">{evidenceName || t("Missing", "غير مرفق")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
