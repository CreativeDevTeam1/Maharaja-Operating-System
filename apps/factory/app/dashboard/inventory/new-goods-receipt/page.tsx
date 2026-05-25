"use client"

import * as React from "react"
import {
  AlertCircle,
  AlertTriangle,
  BadgeCheck,
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  FileCheck2,
  FileText,
  PackageCheck,
  PackagePlus,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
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
  Spinner,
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
import {
  skusApi,
  suppliersApi,
  type Sku,
  type Supplier,
} from "../../../../lib/api"

type InvoiceType =
  | "cash-tax"
  | "cash-no-tax"
  | "postponed-tax"
  | "postponed-no-tax"

type PaymentTerms = "net-30" | "net-60" | "custom"

type SkuOption = {
  id: string
  code: string
  name: string
  isActive: boolean
  perishable: boolean
  currentWac: number
  currentStock: number
}

type ReceiptLine = {
  id: string
  skuId: string
  quantityGrams: string
  unitPrice: string
  expiryDate: string
  perishable: boolean
}

type SaveResult = {
  inventoryBatchId: string
  updatedStock: string
  recalculatedWac: string
  purchaseInvoiceId: string
  financialPushStatus: "Pushed" | "Queued retry"
  attachmentMetadata: string
}

type SavedReceiptDetail = {
  receiptStatus: "Saved"
  supplier: string
  invoiceNumber: string
  invoiceType: string
  paymentTerms: string
  dueDate: string | null
  uploadedInvoiceAttachment: string
  purchaseInvoiceId: string
  financialPushStatus: "Pushed" | "Queued retry"
  auditReference: string
  totalQuantity: number
  totalValue: number
  lines: Array<{
    skuCode: string
    skuName: string
    quantityGrams: number
    unitPricePerGram: number
    lineTotal: number
    generatedBatchId: string
    updatedStockQuantity: number
    previousWac: number
    newWac: number
    wacPriceSpike: boolean
  }>
}

const fallbackSuppliers: Supplier[] = [
  {
    id: "sup-001",
    code: "SUP-001",
    name: "Al-Noor Trading",
    contactPerson: "Nader Salem",
    phone: "+966500000001",
    email: "orders@alnoor.example",
    address: "Riyadh",
    isActive: true,
    createdAtUtc: "",
    updatedAtUtc: "",
  },
  {
    id: "sup-002",
    code: "SUP-002",
    name: "Gulf Supply Co.",
    contactPerson: "Maha Adel",
    phone: "+966500000002",
    email: "supply@gulf.example",
    address: "Jeddah",
    isActive: true,
    createdAtUtc: "",
    updatedAtUtc: "",
  },
  {
    id: "sup-inactive",
    code: "SUP-090",
    name: "Inactive Produce Vendor",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    isActive: false,
    createdAtUtc: "",
    updatedAtUtc: "",
  },
]

const fallbackSkus: SkuOption[] = [
  {
    id: "sku-flour",
    code: "RAW-001",
    name: "Flour Type 55",
    isActive: true,
    perishable: false,
    currentWac: 0.018,
    currentStock: 820000,
  },
  {
    id: "sku-cream",
    code: "RAW-014",
    name: "Heavy Cream",
    isActive: true,
    perishable: true,
    currentWac: 0.095,
    currentStock: 64000,
  },
  {
    id: "sku-saffron",
    code: "RAW-044",
    name: "Saffron Strands",
    isActive: true,
    perishable: false,
    currentWac: 8.5,
    currentStock: 900,
  },
  {
    id: "sku-old",
    code: "RAW-099",
    name: "Inactive Tomato Base",
    isActive: false,
    perishable: true,
    currentWac: 0.047,
    currentStock: 0,
  },
]

const duplicateInvoices = new Set(["INV-9913", "INV-9914", "GULF-2026-018"])

function mapSku(sku: Sku, index: number): SkuOption {
  const lower = `${sku.nameEn} ${sku.classification}`.toLowerCase()
  const perishable =
    lower.includes("cream") ||
    lower.includes("dairy") ||
    lower.includes("fresh") ||
    lower.includes("cheese")

  return {
    id: sku.id,
    code: sku.code,
    name: sku.nameEn,
    isActive: sku.isActive,
    perishable,
    currentWac: [0.018, 0.095, 8.5, 0.032, 0.067][index % 5],
    currentStock: [820000, 64000, 900, 240000, 120000][index % 5],
  }
}

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0)
}

function grams(value: number) {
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

function newLine(sku?: SkuOption): ReceiptLine {
  return {
    id: crypto.randomUUID(),
    skuId: sku?.id ?? "",
    quantityGrams: "",
    unitPrice: "",
    expiryDate: "",
    perishable: sku?.perishable ?? false,
  }
}

function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
  dir,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  disabled?: boolean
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
          disabled={disabled}
          className={cn(
            "h-9 w-full justify-start gap-2 px-2.5 text-start font-normal",
            !value && "text-muted-foreground",
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate" dir="ltr">
            {value || placeholder}
          </span>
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

function FieldBlock({
  label,
  children,
  required,
}: {
  label: string
  children: React.ReactNode
  required?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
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
        <XCircle className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  )
}

export default function NewGoodsReceiptPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [suppliers, setSuppliers] = React.useState<Supplier[]>(fallbackSuppliers)
  const [skus, setSkus] = React.useState<SkuOption[]>(fallbackSkus)
  const [loadingLookups, setLoadingLookups] = React.useState(true)
  const [supplierId, setSupplierId] = React.useState(fallbackSuppliers[0].id)
  const [invoiceNumber, setInvoiceNumber] = React.useState("INV-NEW-001")
  const [invoiceType, setInvoiceType] = React.useState<InvoiceType>("cash-tax")
  const [paymentTerms, setPaymentTerms] = React.useState<PaymentTerms>("net-30")
  const [dueDate, setDueDate] = React.useState("")
  const [attachment, setAttachment] = React.useState<File | null>(null)
  const [attachmentError, setAttachmentError] = React.useState<string | null>(null)
  const [lines, setLines] = React.useState<ReceiptLine[]>([
    newLine(fallbackSkus[0]),
    { ...newLine(fallbackSkus[1]), quantityGrams: "12000", unitPrice: "0.101", expiryDate: "2026-06-20" },
  ])
  const [validated, setValidated] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [saveResult, setSaveResult] = React.useState<SaveResult | null>(null)

  React.useEffect(() => {
    let active = true

    Promise.all([
      suppliersApi.list({ includeInactive: true }).catch(() => fallbackSuppliers),
      skusApi.list({ includeInactive: true }).catch(() => [] as Sku[]),
    ]).then(([supplierRows, skuRows]) => {
      if (!active) return
      setSuppliers(supplierRows.length ? supplierRows : fallbackSuppliers)
      setSkus(skuRows.length ? skuRows.map(mapSku) : fallbackSkus)
      setLoadingLookups(false)
    })

    return () => {
      active = false
    }
  }, [])

  const isPostponed = invoiceType.startsWith("postponed")
  const selectedSupplier = suppliers.find((supplier) => supplier.id === supplierId)

  const lineDetails = React.useMemo(
    () =>
      lines.map((line) => {
        const sku = skus.find((item) => item.id === line.skuId)
        const quantity = Number(line.quantityGrams)
        const unitPrice = Number(line.unitPrice)
        const lineTotal =
          Number.isFinite(quantity) && Number.isFinite(unitPrice)
            ? quantity * unitPrice
            : 0
        const errors = [
          !sku ? "SKU required" : "",
          sku && !sku.isActive ? "Inactive SKU" : "",
          !Number.isFinite(quantity) || quantity <= 0 ? "Quantity must be greater than zero" : "",
          !Number.isFinite(unitPrice) || unitPrice <= 0 ? "Unit price must be greater than zero" : "",
          line.perishable && !line.expiryDate ? "Expiry required" : "",
        ].filter(Boolean)

        return { line, sku, quantity, unitPrice, lineTotal, errors }
      }),
    [lines, skus],
  )

  const totalQuantity = lineDetails.reduce((sum, item) => sum + Math.max(item.quantity || 0, 0), 0)
  const totalValue = lineDetails.reduce((sum, item) => sum + Math.max(item.lineTotal || 0, 0), 0)
  const currentStockValue = lineDetails.reduce(
    (sum, item) => sum + (item.sku ? item.sku.currentStock * item.sku.currentWac : 0),
    0,
  )
  const currentStockQty = lineDetails.reduce(
    (sum, item) => sum + (item.sku ? item.sku.currentStock : 0),
    0,
  )
  const currentWac = currentStockQty > 0 ? currentStockValue / currentStockQty : 0
  const newEstimatedWac =
    currentStockQty + totalQuantity > 0
      ? (currentStockValue + totalValue) / (currentStockQty + totalQuantity)
      : 0
  const wacChange = currentWac > 0 ? ((newEstimatedWac - currentWac) / currentWac) * 100 : 0
  const wacSpike = wacChange > 10
  const duplicateInvoice = duplicateInvoices.has(invoiceNumber.trim().toUpperCase())
  const financeWarning = totalValue > 25000

  const invoiceTypeOptions: Array<{ value: InvoiceType; label: string }> = [
    { value: "cash-tax", label: t("Cash with tax", "نقدي شامل الضريبة") },
    { value: "cash-no-tax", label: t("Cash without tax", "نقدي بدون ضريبة") },
    { value: "postponed-tax", label: t("Postponed with tax", "آجل شامل الضريبة") },
    { value: "postponed-no-tax", label: t("Postponed without tax", "آجل بدون ضريبة") },
  ]

  function errorLabel(error: string) {
    const labels: Record<string, string> = {
      "Missing invoice attachment": t("Missing invoice attachment", "مرفق الفاتورة غير موجود"),
      "Expiry missing for perishable SKU": t("Expiry missing for perishable SKU", "تاريخ الصلاحية غير موجود لصنف قابل للتلف"),
      "Duplicate invoice": t("Duplicate invoice", "فاتورة مكررة"),
      "Invalid supplier/SKU": t("Invalid supplier/SKU", "مورد أو صنف غير صالح"),
      "Quantity less than or equal to zero": t("Quantity less than or equal to zero", "الكمية أقل من أو تساوي صفر"),
      "Upload failure": t("Upload failure", "فشل رفع المرفق"),
      "Finance push failure warning": t("Finance push failure warning", "تحذير فشل الإرسال إلى المالية"),
    }

    return labels[error] ?? error
  }

  function lineStatusLabel(status: string) {
    const labels: Record<string, string> = {
      "SKU required": t("SKU required", "الصنف مطلوب"),
      "Inactive SKU": t("Inactive SKU", "الصنف غير نشط"),
      "Quantity must be greater than zero": t("Quantity must be greater than zero", "يجب أن تكون الكمية أكبر من صفر"),
      "Unit price must be greater than zero": t("Unit price must be greater than zero", "يجب أن يكون سعر الوحدة أكبر من صفر"),
      "Expiry required": t("Expiry required", "تاريخ الصلاحية مطلوب"),
    }

    return labels[status] ?? status
  }

  const validations = [
    {
      label: t("Supplier active?", "هل المورد نشط؟"),
      ok: !!selectedSupplier?.isActive,
      detail: selectedSupplier
        ? selectedSupplier.isActive
          ? t(`${selectedSupplier.name} is active.`, `${selectedSupplier.name} نشط.`)
          : t(`${selectedSupplier.name} is inactive.`, `${selectedSupplier.name} غير نشط.`)
        : t("Choose an active supplier.", "اختر موردا نشطا."),
    },
    {
      label: t("SKU active?", "هل الأصناف نشطة؟"),
      ok: lineDetails.every((item) => !!item.sku?.isActive),
      detail: lineDetails.every((item) => !!item.sku?.isActive)
        ? t("Every receipt line references an active SKU.", "كل أسطر الاستلام مرتبطة بأصناف نشطة.")
        : t("One or more lines reference a missing or inactive SKU.", "سطر واحد أو أكثر مرتبط بصنف غير موجود أو غير نشط."),
    },
    {
      label: t("Quantity is grams?", "هل الكمية بالجرام؟"),
      ok: lineDetails.every((item) => Number.isFinite(item.quantity) && item.quantity > 0),
      detail: t("All entered quantities are interpreted as grams.", "كل الكميات المدخلة يتم تسجيلها بالجرام."),
    },
    {
      label: t("Expiry date required for perishables?", "هل تاريخ الصلاحية مطلوب للأصناف القابلة للتلف؟"),
      ok: lineDetails.every((item) => !item.line.perishable || !!item.line.expiryDate),
      detail: t("Perishable lines must carry an expiry date before save.", "يجب إدخال تاريخ صلاحية لكل صنف قابل للتلف قبل الحفظ."),
    },
    {
      label: t("Invoice attached?", "هل الفاتورة مرفقة؟"),
      ok: !!attachment && !attachmentError,
      detail: attachment
        ? t(`${attachment.name} ready for upload.`, `${attachment.name} جاهز للرفع.`)
        : t("Attach the supplier invoice before saving.", "أرفق فاتورة المورد قبل الحفظ."),
    },
    {
      label: t("Duplicate invoice check", "فحص تكرار الفاتورة"),
      ok: invoiceNumber.trim().length > 0 && !duplicateInvoice,
      detail: duplicateInvoice
        ? t("This supplier invoice number already exists.", "رقم فاتورة المورد موجود مسبقا.")
        : t("No duplicate invoice number found in the local check.", "لم يتم العثور على فاتورة مكررة في الفحص المحلي."),
    },
    {
      label: t("Idempotency / duplicate submission protection", "الحماية من تكرار الإرسال"),
      ok: true,
      detail: t("Save uses a generated submission key and disables repeated clicks while saving.", "الحفظ يستخدم مفتاح إرسال فريد ويمنع الضغط المتكرر أثناء الحفظ."),
    },
  ]

  const blockingErrors = [
    !attachment ? "Missing invoice attachment" : "",
    attachmentError ?? "",
    duplicateInvoice ? "Duplicate invoice" : "",
    !selectedSupplier?.isActive ? "Invalid supplier/SKU" : "",
    lineDetails.some((item) => !item.sku?.isActive) ? "Invalid supplier/SKU" : "",
    lineDetails.some((item) => item.quantity <= 0 || !Number.isFinite(item.quantity))
      ? "Quantity less than or equal to zero"
      : "",
    lineDetails.some((item) => item.line.perishable && !item.line.expiryDate)
      ? "Expiry missing for perishable SKU"
      : "",
  ].filter(Boolean)

  function updateLine(id: string, patch: Partial<ReceiptLine>) {
    setSaveResult(null)
    setLines((current) =>
      current.map((line) => {
        if (line.id !== id) return line
        const next = { ...line, ...patch }
        if (patch.skuId) {
          const sku = skus.find((item) => item.id === patch.skuId)
          next.perishable = sku?.perishable ?? false
          if (!next.perishable) next.expiryDate = ""
        }
        return next
      }),
    )
  }

  function addLine() {
    setLines((current) => [...current, newLine()])
  }

  function removeLine(id: string) {
    setLines((current) =>
      current.length === 1 ? current : current.filter((line) => line.id !== id),
    )
  }

  function handleAttachment(file: File | null) {
    setSaveResult(null)
    setAttachment(file)
    if (file?.name.toLowerCase().includes("fail")) {
      setAttachmentError("Upload failure")
    } else {
      setAttachmentError(null)
    }
  }

  async function saveReceipt() {
    setValidated(true)
    setSaveResult(null)
    if (blockingErrors.length > 0) return

    setSaving(true)
    const idempotencyKey = crypto.randomUUID().slice(0, 8).toUpperCase()
    await new Promise((resolve) => setTimeout(resolve, 650))
    setSaveResult({
      inventoryBatchId: `IB-${idempotencyKey}`,
      updatedStock: grams(currentStockQty + totalQuantity),
      recalculatedWac: money(newEstimatedWac),
      purchaseInvoiceId: `PI-${new Date().getFullYear()}-${idempotencyKey.slice(0, 4)}`,
      financialPushStatus: financeWarning ? "Queued retry" : "Pushed",
      attachmentMetadata: attachment
        ? `${attachment.name} - ${Math.ceil(attachment.size / 1024)} KB`
        : "No attachment",
    })
    const detail: SavedReceiptDetail = {
      receiptStatus: "Saved",
      supplier: selectedSupplier?.name ?? "Unknown supplier",
      invoiceNumber,
      invoiceType: invoiceTypeOptions.find((option) => option.value === invoiceType)?.label ?? invoiceType,
      paymentTerms:
        paymentTerms === "net-30"
          ? "Net 30"
          : paymentTerms === "net-60"
            ? "Net 60"
            : "Custom due date",
      dueDate: isPostponed ? dueDate || null : null,
      uploadedInvoiceAttachment: attachment
        ? `${attachment.name} - ${Math.ceil(attachment.size / 1024)} KB`
        : "No attachment",
      purchaseInvoiceId: `PI-${new Date().getFullYear()}-${idempotencyKey.slice(0, 4)}`,
      financialPushStatus: financeWarning ? "Queued retry" : "Pushed",
      auditReference: `AUD-${idempotencyKey}-${Date.now().toString().slice(-5)}`,
      totalQuantity,
      totalValue,
      lines: lineDetails.map((item, index) => {
        const previousWac = item.sku?.currentWac ?? 0
        const stockBefore = item.sku?.currentStock ?? 0
        const newWac =
          stockBefore + item.quantity > 0
            ? ((stockBefore * previousWac) + item.lineTotal) / (stockBefore + item.quantity)
            : item.unitPrice
        const lineWacChange = previousWac > 0 ? ((newWac - previousWac) / previousWac) * 100 : 0

        return {
          skuCode: item.sku?.code ?? "SKU",
          skuName: item.sku?.name ?? "Unknown SKU",
          quantityGrams: item.quantity,
          unitPricePerGram: item.unitPrice,
          lineTotal: item.lineTotal,
          generatedBatchId: `IB-${idempotencyKey}-${String(index + 1).padStart(2, "0")}`,
          updatedStockQuantity: stockBefore + item.quantity,
          previousWac,
          newWac,
          wacPriceSpike: lineWacChange > 10,
        }
      }),
    }

    sessionStorage.setItem("maharaja_last_goods_receipt", JSON.stringify(detail))
    setSaving(false)
    window.location.href = "/dashboard/inventory/goods-receipts/saved"
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-green-500/10 ring-1 ring-green-500/20">
            <PackageCheck className="size-5 text-green-700 dark:text-green-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("New Goods Receipt", "استلام بضاعة جديد")}
              </h1>
              <Badge variant="outline" className="border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400">
                {t("Draft", "مسودة")}
              </Badge>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                {t("Main Inventory", "المخزن الرئيسي")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Record supplier-delivered stock into Main Inventory.", "تسجيل المخزون الذي تم توريده من الموردين إلى المخزن الرئيسي.")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">{t("Cancel", "إلغاء")}</a>
          </Button>
          <Button size="sm" className="gap-1.5" onClick={saveReceipt} disabled={saving}>
            {saving ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}
            {t("Save Receipt", "حفظ الاستلام")}
          </Button>
        </div>
      </div>

      {validated && blockingErrors.length > 0 && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("Receipt cannot be saved", "لا يمكن حفظ الاستلام")}</AlertTitle>
          <AlertDescription>
            {Array.from(new Set(blockingErrors)).map(errorLabel).join(", ")}
          </AlertDescription>
        </Alert>
      )}

      {financeWarning && (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <AlertTriangle className="size-4" />
          <AlertTitle>{t("Finance push failure warning", "تحذير فشل الإرسال إلى المالية")}</AlertTitle>
          <AlertDescription>
            {t("High-value receipts are saved, then queued for Finance retry if the push times out.", "يتم حفظ الاستلامات عالية القيمة ثم وضعها في قائمة إعادة المحاولة المالية إذا انتهت مهلة الإرسال.")}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <FileText className="size-4 text-muted-foreground" />
                {t("Supplier & Invoice", "المورد والفاتورة")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Supplier, invoice classification, terms, due date, and source document.", "المورد، نوع الفاتورة، شروط الدفع، تاريخ الاستحقاق، ومستند الفاتورة.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <FieldBlock label={t("Supplier dropdown", "قائمة المورد")} required>
                  <Select value={supplierId} onValueChange={setSupplierId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={t("Select supplier", "اختر المورد")} />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((supplier) => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldBlock>

                <FieldBlock label={t("Invoice number", "رقم الفاتورة")} required>
                  <Input
                    value={invoiceNumber}
                    onChange={(event) => {
                      setSaveResult(null)
                      setInvoiceNumber(event.target.value)
                    }}
                    className="font-mono"
                    dir="ltr"
                  />
                </FieldBlock>

                <FieldBlock label={t("Invoice type", "نوع الفاتورة")} required>
                  <Select
                    value={invoiceType}
                    onValueChange={(value) => setInvoiceType(value as InvoiceType)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {invoiceTypeOptions.map(({ value, label }) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldBlock>

                <FieldBlock label={t("Payment terms", "شروط الدفع")}>
                  <Select
                    value={paymentTerms}
                    onValueChange={(value) => setPaymentTerms(value as PaymentTerms)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="net-30">{t("Net 30", "صافي 30")}</SelectItem>
                      <SelectItem value="net-60">{t("Net 60", "صافي 60")}</SelectItem>
                      <SelectItem value="custom">{t("Custom due date", "تاريخ استحقاق مخصص")}</SelectItem>
                    </SelectContent>
                  </Select>
                </FieldBlock>

                {isPostponed && (
                  <FieldBlock label={t("Due date", "تاريخ الاستحقاق")} required>
                    <DatePicker
                      value={dueDate}
                      onChange={setDueDate}
                      placeholder={t("Select due date", "اختر تاريخ الاستحقاق")}
                      dir={isRtl ? "rtl" : "ltr"}
                    />
                  </FieldBlock>
                )}

                <FieldBlock label={t("Invoice attachment upload", "رفع مرفق الفاتورة")} required>
                  <div className="flex items-center gap-2">
                    <Input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(event) => handleAttachment(event.target.files?.[0] ?? null)}
                    />
                    <Upload className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                  {attachmentError && (
                    <p className="text-xs font-medium text-destructive">{errorLabel(attachmentError)}</p>
                  )}
                </FieldBlock>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                    <PackagePlus className="size-4 text-muted-foreground" />
                    {t("Receipt Lines", "أسطر الاستلام")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t("Editable supplier stock lines. Quantities are recorded in grams.", "أسطر مخزون قابلة للتعديل من المورد. يتم تسجيل الكميات بالجرام.")}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setValidated(true)}>
                    <ShieldCheck className="size-3.5" />
                    {t("Validate lines", "تحقق من الأسطر")}
                  </Button>
                  <Button size="sm" className="gap-1.5" onClick={addLine}>
                    <Plus className="size-3.5" />
                    {t("Add line", "إضافة سطر")}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-52 ps-4">{t("SKU dropdown", "قائمة الصنف")}</TableHead>
                      <TableHead className="min-w-32">{t("Quantity in grams", "الكمية بالجرام")}</TableHead>
                      <TableHead className="min-w-36">{t("Unit price per gram", "سعر الجرام")}</TableHead>
                      <TableHead className="min-w-36">{t("Expiry date", "تاريخ الصلاحية")}</TableHead>
                      <TableHead className="min-w-32">{t("Perishable indicator", "قابل للتلف")}</TableHead>
                      <TableHead className="min-w-28">{t("Line total", "إجمالي السطر")}</TableHead>
                      <TableHead className="min-w-36">{t("Validation status", "حالة التحقق")}</TableHead>
                      <TableHead className="sticky end-0 z-20 w-16 bg-card pe-4 text-end shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                        {t("Remove", "حذف")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lineDetails.map(({ line, sku, lineTotal, errors }) => (
                      <TableRow key={line.id}>
                        <TableCell className="ps-4">
                          <Select
                            value={line.skuId}
                            onValueChange={(value) => updateLine(line.id, { skuId: value })}
                          >
                            <SelectTrigger className="h-8 w-full">
                              <SelectValue placeholder={t("Choose SKU", "اختر الصنف")} />
                            </SelectTrigger>
                            <SelectContent>
                              {skus.map((item) => (
                                <SelectItem key={item.id} value={item.id}>
                                  {item.code} - {item.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="1"
                            value={line.quantityGrams}
                            onChange={(event) =>
                              updateLine(line.id, { quantityGrams: event.target.value })
                            }
                            className="h-8 font-mono"
                            dir="ltr"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.001"
                            value={line.unitPrice}
                            onChange={(event) =>
                              updateLine(line.id, { unitPrice: event.target.value })
                            }
                            className="h-8 font-mono"
                            dir="ltr"
                          />
                        </TableCell>
                        <TableCell>
                          <DatePicker
                            value={line.expiryDate}
                            onChange={(value) => updateLine(line.id, { expiryDate: value })}
                            placeholder={t("Select expiry", "اختر الصلاحية")}
                            disabled={!line.perishable}
                            dir={isRtl ? "rtl" : "ltr"}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={line.perishable}
                              onCheckedChange={(checked) =>
                                updateLine(line.id, {
                                  perishable: checked,
                                  expiryDate: checked ? line.expiryDate : "",
                                })
                              }
                            />
                            <span className="text-xs text-muted-foreground">
                              {line.perishable ? t("Perishable", "قابل للتلف") : t("No", "لا")}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">
                          {money(lineTotal)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "h-5 text-[10px]",
                              errors.length
                                ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                                : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                            )}
                          >
                            {errors.length ? lineStatusLabel(errors[0]) : sku?.isActive ? t("Valid", "صالح") : t("Pending", "معلق")}
                          </Badge>
                        </TableCell>
                        <TableCell className="sticky end-0 z-10 bg-card pe-4 text-end shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => removeLine(line.id)}
                            disabled={lines.length === 1}
                            aria-label={t("Remove line", "حذف السطر")}
                          >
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
                <CircleDollarSign className="size-4 text-muted-foreground" />
                {t("Cost & Stock Preview", "معاينة التكلفة والمخزون")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Calculated before save from the receipt lines and current WAC.", "يتم الحساب قبل الحفظ من أسطر الاستلام ومتوسط التكلفة المرجح الحالي.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  [t("Total received quantity", "إجمالي الكمية المستلمة"), grams(totalQuantity)],
                  [t("Total receipt value", "إجمالي قيمة الاستلام"), money(totalValue)],
                  [t("Current WAC", "متوسط التكلفة الحالي"), money(currentWac)],
                  [t("New estimated WAC", "متوسط التكلفة المتوقع"), money(newEstimatedWac)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md border border-border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-foreground">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <div
                  className={cn(
                    "rounded-md border p-3",
                    wacSpike
                      ? "border-yellow-500/30 bg-yellow-500/[0.06]"
                      : "border-border bg-muted/30",
                  )}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className={cn(
                        "mt-0.5 size-4 shrink-0",
                        wacSpike
                          ? "text-yellow-700 dark:text-yellow-400"
                          : "text-muted-foreground",
                      )}
                    />
                    <div>
                      <p className="text-sm font-medium">
                        {t("WAC price spike warning if over threshold", "تحذير ارتفاع متوسط التكلفة عند تجاوز الحد")}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {wacSpike
                          ? t(`Estimated WAC moves ${wacChange.toFixed(1)}%, above the 10% threshold.`, `تغير متوسط التكلفة المتوقع ${wacChange.toFixed(1)}%، وهو أعلى من حد 10%.`)
                          : t(`Estimated WAC movement is ${wacChange.toFixed(1)}%, within threshold.`, `تغير متوسط التكلفة المتوقع ${wacChange.toFixed(1)}%، وهو ضمن الحد.`)}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <div className="flex items-start gap-2">
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{t("Batch creation preview", "معاينة إنشاء الدفعات")}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {t(
                          `${lineDetails.length} inventory batch${lineDetails.length === 1 ? "" : "es"} will be created in Main Inventory.`,
                          `سيتم إنشاء ${lineDetails.length} دفعة مخزون في المخزن الرئيسي.`,
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <FileCheck2 className="size-4 text-muted-foreground" />
                {t("Save Result", "نتيجة الحفظ")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Returned system result after the receipt save is accepted.", "نتيجة النظام بعد قبول حفظ الاستلام.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {saveResult ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    [t("InventoryBatch ID", "رقم دفعة المخزون"), saveResult.inventoryBatchId],
                    [t("Updated stock", "المخزون بعد التحديث"), saveResult.updatedStock],
                    [t("Recalculated WAC", "متوسط التكلفة بعد إعادة الحساب"), saveResult.recalculatedWac],
                    [t("PurchaseInvoice ID", "رقم فاتورة الشراء"), saveResult.purchaseInvoiceId],
                    [t("Financial push status", "حالة الإرسال إلى المالية"), t(saveResult.financialPushStatus, saveResult.financialPushStatus === "Pushed" ? "تم الإرسال" : "في قائمة إعادة المحاولة")],
                    [t("Attachment metadata", "بيانات المرفق"), saveResult.attachmentMetadata],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-md border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="mt-1.5 break-words font-mono text-xs font-semibold text-foreground">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
                  <CalendarClock className="size-4" />
                  {t("Save the draft to see IDs, recalculated stock, WAC, finance push, and attachment metadata.", "احفظ المسودة لعرض الأرقام المرجعية والمخزون المحدث ومتوسط التكلفة وحالة الإرسال المالي وبيانات المرفق.")}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="xl:sticky xl:top-20">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                    <ShieldCheck className="size-4 text-muted-foreground" />
                    {t("System Validation Panel", "لوحة تحقق النظام")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t("Live checks before Save Receipt.", "فحوصات مباشرة قبل حفظ الاستلام.")}
                  </CardDescription>
                </div>
                {loadingLookups && <RefreshCw className="size-4 animate-spin text-muted-foreground" />}
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {validations.map((item) => (
                <ValidationItem
                  key={item.label}
                  label={item.label}
                  ok={item.ok}
                  detail={item.detail}
                />
              ))}

              <Separator className="my-3" />

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("Error States", "حالات الخطأ")}
                </p>
                {[
                  "Missing invoice attachment",
                  "Expiry missing for perishable SKU",
                  "Duplicate invoice",
                  "Invalid supplier/SKU",
                  "Quantity less than or equal to zero",
                  "Upload failure",
                  "Finance push failure warning",
                ].map((label) => {
                  const active =
                    blockingErrors.includes(label) ||
                    (label === "Finance push failure warning" && financeWarning)

                  return (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2"
                    >
                      <span className="text-xs text-foreground">{errorLabel(label)}</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 text-[10px]",
                          active
                            ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                            : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                        )}
                      >
                        {active ? t("Active", "نشط") : t("Clear", "سليم")}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
