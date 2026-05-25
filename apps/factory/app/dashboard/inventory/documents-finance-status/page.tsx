"use client"

import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Filter,
  Paperclip,
  PackageSearch,
  ReceiptText,
  RefreshCcw,
  Search,
  Send,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Calendar as CalendarComponent,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"
import type { DateRange } from "react-day-picker"

type FinancePushStatus = "Pushed" | "Pending" | "Failed" | "Not applicable"

type DocStatus =
  | "Draft"
  | "Posted"
  | "Paid"
  | "Partially paid"
  | "Overdue"
  | "Open"
  | "Closed"
  | "Reconciled"
  | "Open balance"
  | "Variance"

type PurchaseInvoice = {
  invoiceId: string
  invoiceNumber: string
  supplier: string
  invoiceType: "Standard" | "Credit Note" | "Debit Note"
  taxStatus: "Taxable 15%" | "Zero-rated" | "Exempt"
  paymentTerms: "Net 7" | "Net 14" | "Net 30" | "Net 60" | "On delivery"
  documentDate: string
  dueDate: string
  totalAmount: number
  paidAmount: number
  outstandingAmount: number
  paymentStatus: "Unpaid" | "Partially paid" | "Paid" | "Overdue"
  status: DocStatus
  financePushStatus: FinancePushStatus
  attachment: string | null
  linkedGoodsReceipt: string
  movementSummary: string
}

type TransferVoucher = {
  voucherId: string
  voucherNumber: string
  sourceLocation: string
  destinationLocation: string
  stockMovementIds: string[]
  totalAmount: number
  documentDate: string
  movementSummary: string
  status: DocStatus
  financePushStatus: FinancePushStatus
  reason: "Kitchen Dispatch" | "Branch Dispatch" | "Employee Consumption" | "Adjustment"
}

type StockMovement = {
  movementId: string
  movementType: "GOODS_RECEIPT" | "KITCHEN_DISPATCH" | "BRANCH_DISPATCH" | "EMPLOYEE_CONSUMPTION" | "ADJUSTMENT"
  sku: string
  batchId: string | null
  quantityGrams: number
  fromLocation: string
  toLocation: string
  unitCost: number
  totalCost: number
  createdAt: string
  linkedDocument: string
  linkedDocumentHref: string
  status: DocStatus
}

type DeliveryLedger = {
  ledgerId: string
  requestId: string
  destination: string
  classification: "Kitchen" | "Branch"
  approvedQuantityGrams: number
  dispatchedQuantityGrams: number
  receivedQuantityGrams: number
  remainingBalanceGrams: number
  status: DocStatus
  lastUpdate: string
}

type FinancialPushLog = {
  logId: string
  recordType: "PurchaseInvoice" | "TransferVoucher" | "StockMovement"
  recordId: string
  pushStatus: "Success" | "Failed"
  retryCount: number
  errorMessage: string | null
  pushedAt: string
  amount: number
  linkedHref: string
}

const purchaseInvoices: PurchaseInvoice[] = [
  {
    invoiceId: "INV-9913",
    invoiceNumber: "GS-2026-0512",
    supplier: "Gulf Supply Co.",
    invoiceType: "Standard",
    taxStatus: "Taxable 15%",
    paymentTerms: "Net 30",
    documentDate: "2026-05-20",
    dueDate: "2026-06-19",
    totalAmount: 18640,
    paidAmount: 0,
    outstandingAmount: 18640,
    paymentStatus: "Unpaid",
    status: "Posted",
    financePushStatus: "Failed",
    attachment: "GS-2026-0512.pdf",
    linkedGoodsReceipt: "GR-4421",
    movementSummary: "Saffron Strands · Flour Type 55 · Heavy Cream",
  },
  {
    invoiceId: "INV-9908",
    invoiceNumber: "SR-2026-0488",
    supplier: "Spice Route Co.",
    invoiceType: "Standard",
    taxStatus: "Taxable 15%",
    paymentTerms: "Net 14",
    documentDate: "2026-05-18",
    dueDate: "2026-06-01",
    totalAmount: 8420,
    paidAmount: 8420,
    outstandingAmount: 0,
    paymentStatus: "Paid",
    status: "Paid",
    financePushStatus: "Pushed",
    attachment: "SR-2026-0488.pdf",
    linkedGoodsReceipt: "GR-4418",
    movementSummary: "Cardamom · Cinnamon Sticks · Saffron Strands",
  },
  {
    invoiceId: "INV-9902",
    invoiceNumber: "DC-2026-0314",
    supplier: "Dairy Co-op",
    invoiceType: "Standard",
    taxStatus: "Taxable 15%",
    paymentTerms: "Net 7",
    documentDate: "2026-05-12",
    dueDate: "2026-05-19",
    totalAmount: 12300,
    paidAmount: 6150,
    outstandingAmount: 6150,
    paymentStatus: "Partially paid",
    status: "Partially paid",
    financePushStatus: "Pushed",
    attachment: "DC-2026-0314.pdf",
    linkedGoodsReceipt: "GR-4410",
    movementSummary: "Heavy Cream · Mozzarella · Butter",
  },
  {
    invoiceId: "INV-9889",
    invoiceNumber: "GR-2026-0205",
    supplier: "Grains Wholesale",
    invoiceType: "Standard",
    taxStatus: "Taxable 15%",
    paymentTerms: "Net 30",
    documentDate: "2026-04-22",
    dueDate: "2026-05-22",
    totalAmount: 24800,
    paidAmount: 0,
    outstandingAmount: 24800,
    paymentStatus: "Overdue",
    status: "Overdue",
    financePushStatus: "Pushed",
    attachment: "GR-2026-0205.pdf",
    linkedGoodsReceipt: "GR-4398",
    movementSummary: "Flour Type 55 · Sugar · Yeast",
  },
  {
    invoiceId: "INV-9876",
    invoiceNumber: "SR-2026-0455",
    supplier: "Spice Route Co.",
    invoiceType: "Credit Note",
    taxStatus: "Taxable 15%",
    paymentTerms: "Net 14",
    documentDate: "2026-05-10",
    dueDate: "2026-05-24",
    totalAmount: -1240,
    paidAmount: -1240,
    outstandingAmount: 0,
    paymentStatus: "Paid",
    status: "Posted",
    financePushStatus: "Pushed",
    attachment: "SR-2026-0455-CN.pdf",
    linkedGoodsReceipt: "GR-4391",
    movementSummary: "Damaged Cinnamon Sticks return",
  },
]

const transferVouchers: TransferVoucher[] = [
  {
    voucherId: "TV-1831",
    voucherNumber: "TV-2026-1831",
    sourceLocation: "Main Inventory",
    destinationLocation: "Main Kitchen",
    stockMovementIds: ["SM-9920", "SM-9921"],
    totalAmount: 4632,
    documentDate: "2026-05-24",
    movementSummary: "Heavy Cream · 48,000 g",
    status: "Posted",
    financePushStatus: "Pushed",
    reason: "Kitchen Dispatch",
  },
  {
    voucherId: "TV-1828",
    voucherNumber: "TV-2026-1828",
    sourceLocation: "Main Inventory",
    destinationLocation: "Spices Kitchen",
    stockMovementIds: ["SM-9911"],
    totalAmount: 1840,
    documentDate: "2026-05-24",
    movementSummary: "Saffron Strands · 320 g (partial)",
    status: "Open",
    financePushStatus: "Pending",
    reason: "Kitchen Dispatch",
  },
  {
    voucherId: "TV-1819",
    voucherNumber: "TV-2026-1819",
    sourceLocation: "Main Inventory",
    destinationLocation: "Branch Riyadh-01",
    stockMovementIds: ["SM-9883", "SM-9884", "SM-9885"],
    totalAmount: 7280,
    documentDate: "2026-05-22",
    movementSummary: "Flour Type 55 · 50,000 g",
    status: "Variance",
    financePushStatus: "Pushed",
    reason: "Branch Dispatch",
  },
  {
    voucherId: "TV-1815",
    voucherNumber: "TV-2026-1815",
    sourceLocation: "Main Inventory",
    destinationLocation: "Employee Pantry",
    stockMovementIds: ["SM-9871"],
    totalAmount: 122.4,
    documentDate: "2026-05-21",
    movementSummary: "Coffee Beans · 1,200 g (consumption)",
    status: "Posted",
    financePushStatus: "Pushed",
    reason: "Employee Consumption",
  },
  {
    voucherId: "ADJ-TV-3398",
    voucherNumber: "TV-2026-ADJ-3398",
    sourceLocation: "Main Inventory",
    destinationLocation: "Write-off / Spoilage",
    stockMovementIds: ["SM-9862"],
    totalAmount: 112.8,
    documentDate: "2026-05-20",
    movementSummary: "Heavy Cream · 1,200 g (spoilage)",
    status: "Posted",
    financePushStatus: "Pushed",
    reason: "Adjustment",
  },
]

const stockMovements: StockMovement[] = [
  {
    movementId: "SM-9920",
    movementType: "KITCHEN_DISPATCH",
    sku: "Heavy Cream · 1L",
    batchId: "B-3402",
    quantityGrams: 48000,
    fromLocation: "Main Inventory",
    toLocation: "Main Kitchen",
    unitCost: 0.0965,
    totalCost: 4632,
    createdAt: "2026-05-24, 13:42",
    linkedDocument: "TV-1831",
    linkedDocumentHref: "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result",
    status: "Posted",
  },
  {
    movementId: "SM-9911",
    movementType: "KITCHEN_DISPATCH",
    sku: "Saffron Strands · 10g",
    batchId: "B-1190",
    quantityGrams: 320,
    fromLocation: "Main Inventory",
    toLocation: "Spices Kitchen",
    unitCost: 5.75,
    totalCost: 1840,
    createdAt: "2026-05-24, 10:18",
    linkedDocument: "TV-1828",
    linkedDocumentHref: "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result",
    status: "Open",
  },
  {
    movementId: "SM-9883",
    movementType: "BRANCH_DISPATCH",
    sku: "Flour Type 55 · 25kg",
    batchId: "B-4475",
    quantityGrams: 50000,
    fromLocation: "Main Inventory",
    toLocation: "Branch Riyadh-01",
    unitCost: 0.1456,
    totalCost: 7280,
    createdAt: "2026-05-22, 09:30",
    linkedDocument: "TV-1819",
    linkedDocumentHref: "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result",
    status: "Variance",
  },
  {
    movementId: "SM-9871",
    movementType: "EMPLOYEE_CONSUMPTION",
    sku: "Coffee Beans · 1kg",
    batchId: "B-2210",
    quantityGrams: 1200,
    fromLocation: "Main Inventory",
    toLocation: "Employee Pantry",
    unitCost: 0.102,
    totalCost: 122.4,
    createdAt: "2026-05-21, 18:05",
    linkedDocument: "TV-1815",
    linkedDocumentHref: "/dashboard/inventory/employee-consumption-record/approval-status",
    status: "Posted",
  },
  {
    movementId: "SM-9862",
    movementType: "ADJUSTMENT",
    sku: "Heavy Cream · 1L",
    batchId: "B-3398",
    quantityGrams: 1200,
    fromLocation: "Main Inventory",
    toLocation: "Write-off / Spoilage",
    unitCost: 0.094,
    totalCost: 112.8,
    createdAt: "2026-05-20, 15:11",
    linkedDocument: "ADJ-TV-3398",
    linkedDocumentHref: "/dashboard/inventory/inventory-adjustment/approval-status",
    status: "Posted",
  },
  {
    movementId: "SM-9850",
    movementType: "GOODS_RECEIPT",
    sku: "Saffron Strands · 10g",
    batchId: "B-1190",
    quantityGrams: 2000,
    fromLocation: "Gulf Supply Co.",
    toLocation: "Main Inventory",
    unitCost: 5.75,
    totalCost: 11500,
    createdAt: "2026-05-20, 09:02",
    linkedDocument: "GR-4421",
    linkedDocumentHref: "/dashboard/inventory/goods-receipts/saved",
    status: "Posted",
  },
]

const deliveryLedgers: DeliveryLedger[] = [
  {
    ledgerId: "DL-2204",
    requestId: "KR-2034",
    destination: "Main Kitchen",
    classification: "Kitchen",
    approvedQuantityGrams: 48000,
    dispatchedQuantityGrams: 48000,
    receivedQuantityGrams: 48000,
    remainingBalanceGrams: 0,
    status: "Closed",
    lastUpdate: "2026-05-24, 14:10",
  },
  {
    ledgerId: "DL-2203",
    requestId: "KR-2025",
    destination: "Spices Kitchen",
    classification: "Kitchen",
    approvedQuantityGrams: 56000,
    dispatchedQuantityGrams: 42000,
    receivedQuantityGrams: 42000,
    remainingBalanceGrams: 14000,
    status: "Open balance",
    lastUpdate: "2026-05-24, 11:45",
  },
  {
    ledgerId: "DL-2207",
    requestId: "BDD-1129",
    destination: "Branch Riyadh-01",
    classification: "Branch",
    approvedQuantityGrams: 50000,
    dispatchedQuantityGrams: 50000,
    receivedQuantityGrams: 46500,
    remainingBalanceGrams: 3500,
    status: "Variance",
    lastUpdate: "2026-05-23, 16:22",
  },
  {
    ledgerId: "DL-2188",
    requestId: "BDD-1108",
    destination: "Branch Riyadh-02",
    classification: "Branch",
    approvedQuantityGrams: 75000,
    dispatchedQuantityGrams: 75000,
    receivedQuantityGrams: 75000,
    remainingBalanceGrams: 0,
    status: "Reconciled",
    lastUpdate: "2026-05-21, 09:58",
  },
]

const financialPushLogs: FinancialPushLog[] = [
  {
    logId: "FPL-30122",
    recordType: "PurchaseInvoice",
    recordId: "INV-9913",
    pushStatus: "Failed",
    retryCount: 3,
    errorMessage: "Finance system timeout (504) after 30 s — gateway unavailable.",
    pushedAt: "2026-05-24, 04:11",
    amount: 18640,
    linkedHref: "/dashboard/inventory/goods-receipts/saved",
  },
  {
    logId: "FPL-30119",
    recordType: "TransferVoucher",
    recordId: "TV-1831",
    pushStatus: "Success",
    retryCount: 0,
    errorMessage: null,
    pushedAt: "2026-05-24, 13:48",
    amount: 4632,
    linkedHref: "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result",
  },
  {
    logId: "FPL-30118",
    recordType: "PurchaseInvoice",
    recordId: "INV-9908",
    pushStatus: "Success",
    retryCount: 1,
    errorMessage: null,
    pushedAt: "2026-05-18, 10:30",
    amount: 8420,
    linkedHref: "/dashboard/inventory/goods-receipts/saved",
  },
  {
    logId: "FPL-30115",
    recordType: "TransferVoucher",
    recordId: "TV-1819",
    pushStatus: "Success",
    retryCount: 0,
    errorMessage: null,
    pushedAt: "2026-05-22, 10:02",
    amount: 7280,
    linkedHref: "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result",
  },
  {
    logId: "FPL-30099",
    recordType: "PurchaseInvoice",
    recordId: "INV-9902",
    pushStatus: "Success",
    retryCount: 0,
    errorMessage: null,
    pushedAt: "2026-05-12, 11:14",
    amount: 12300,
    linkedHref: "/dashboard/inventory/goods-receipts/saved",
  },
  {
    logId: "FPL-30074",
    recordType: "StockMovement",
    recordId: "SM-9862",
    pushStatus: "Success",
    retryCount: 0,
    errorMessage: null,
    pushedAt: "2026-05-20, 15:14",
    amount: 112.8,
    linkedHref: "/dashboard/inventory/inventory-adjustment/approval-status",
  },
]

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0)
}

function formatGrams(value: number) {
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} g`
}

function formatDateLabel(date: Date | undefined, isRtl: boolean) {
  if (!date) return ""
  return new Intl.DateTimeFormat(isRtl ? "ar-EG" : "en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(date)
}

function pushStatusBadgeClass(status: FinancePushStatus) {
  if (status === "Pushed") return "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
  if (status === "Pending") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
  if (status === "Failed") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
  return "border-border bg-muted text-muted-foreground"
}

function statusBadgeClass(status: DocStatus) {
  if (status === "Paid" || status === "Closed" || status === "Reconciled" || status === "Posted") {
    return "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
  }
  if (status === "Partially paid" || status === "Open" || status === "Open balance") {
    return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
  }
  if (status === "Overdue" || status === "Variance") {
    return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
  }
  return "border-border bg-muted text-muted-foreground"
}

function Metric({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: React.ElementType
  label: string
  value: React.ReactNode
  tone?: "default" | "success" | "warning" | "danger" | "info"
}) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md",
            tone === "success" && "bg-green-500/10 text-green-700 dark:text-green-400",
            tone === "warning" && "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
            tone === "danger" && "bg-red-500/10 text-red-700 dark:text-red-400",
            tone === "info" && "bg-blue-500/10 text-blue-700 dark:text-blue-400",
            tone === "default" && "bg-background text-muted-foreground",
          )}
        >
          <Icon className="size-3.5" />
        </span>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
      <div className="mt-3 break-words font-mono text-sm font-semibold tabular-nums text-foreground">
        {value}
      </div>
    </div>
  )
}

export default function DocumentsFinanceStatusPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [tab, setTab] = React.useState<
    "invoices" | "vouchers" | "movements" | "ledgers" | "push-log"
  >("invoices")
  const [search, setSearch] = React.useState("")
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(undefined)
  const [docTypeFilter, setDocTypeFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [pushFilter, setPushFilter] = React.useState<FinancePushStatus | "all">("all")
  const [selectedInvoiceId, setSelectedInvoiceId] = React.useState<string>(purchaseInvoices[0]?.invoiceId ?? "")
  const [selectedVoucherId, setSelectedVoucherId] = React.useState<string>(transferVouchers[0]?.voucherId ?? "")

  React.useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const t = params.get("tab")
    if (t === "invoices" || t === "vouchers" || t === "movements" || t === "ledgers" || t === "push-log") {
      setTab(t)
    }
  }, [])

  const within = React.useCallback(
    (iso: string) => {
      if (!dateRange?.from && !dateRange?.to) return true
      const ts = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).getTime()
      const fromOk = dateRange?.from ? ts >= dateRange.from.getTime() : true
      const toOk = dateRange?.to ? ts <= dateRange.to.getTime() + 24 * 60 * 60 * 1000 - 1 : true
      return fromOk && toOk
    },
    [dateRange],
  )

  const matchSearch = React.useCallback(
    (haystack: string) => {
      if (!search.trim()) return true
      return haystack.toLowerCase().includes(search.trim().toLowerCase())
    },
    [search],
  )

  const filteredInvoices = React.useMemo(
    () =>
      purchaseInvoices.filter((row) => {
        if (!within(row.documentDate)) return false
        if (docTypeFilter !== "all" && row.invoiceType !== docTypeFilter) return false
        if (statusFilter !== "all" && row.status !== statusFilter) return false
        if (pushFilter !== "all" && row.financePushStatus !== pushFilter) return false
        return matchSearch(`${row.invoiceNumber} ${row.invoiceId} ${row.supplier} ${row.movementSummary}`)
      }),
    [within, docTypeFilter, statusFilter, pushFilter, matchSearch],
  )

  const filteredVouchers = React.useMemo(
    () =>
      transferVouchers.filter((row) => {
        if (!within(row.documentDate)) return false
        if (docTypeFilter !== "all" && row.reason !== docTypeFilter) return false
        if (statusFilter !== "all" && row.status !== statusFilter) return false
        if (pushFilter !== "all" && row.financePushStatus !== pushFilter) return false
        return matchSearch(`${row.voucherNumber} ${row.voucherId} ${row.sourceLocation} ${row.destinationLocation} ${row.movementSummary}`)
      }),
    [within, docTypeFilter, statusFilter, pushFilter, matchSearch],
  )

  const filteredMovements = React.useMemo(
    () =>
      stockMovements.filter((row) => {
        const iso = row.createdAt.slice(0, 10)
        if (!within(iso)) return false
        if (docTypeFilter !== "all" && row.movementType !== docTypeFilter) return false
        if (statusFilter !== "all" && row.status !== statusFilter) return false
        return matchSearch(`${row.movementId} ${row.sku} ${row.fromLocation} ${row.toLocation} ${row.linkedDocument}`)
      }),
    [within, docTypeFilter, statusFilter, matchSearch],
  )

  const filteredLedgers = React.useMemo(
    () =>
      deliveryLedgers.filter((row) => {
        const iso = row.lastUpdate.slice(0, 10)
        if (!within(iso)) return false
        if (docTypeFilter !== "all" && row.classification !== docTypeFilter) return false
        if (statusFilter !== "all" && row.status !== statusFilter) return false
        return matchSearch(`${row.ledgerId} ${row.requestId} ${row.destination}`)
      }),
    [within, docTypeFilter, statusFilter, matchSearch],
  )

  const filteredPushLogs = React.useMemo(
    () =>
      financialPushLogs.filter((row) => {
        const iso = row.pushedAt.slice(0, 10)
        if (!within(iso)) return false
        if (docTypeFilter !== "all" && row.recordType !== docTypeFilter) return false
        if (pushFilter !== "all") {
          if (pushFilter === "Pushed" && row.pushStatus !== "Success") return false
          if (pushFilter === "Failed" && row.pushStatus !== "Failed") return false
          if (pushFilter === "Pending") return false
        }
        return matchSearch(`${row.logId} ${row.recordId} ${row.errorMessage ?? ""}`)
      }),
    [within, docTypeFilter, pushFilter, matchSearch],
  )

  const selectedInvoice = filteredInvoices.find((row) => row.invoiceId === selectedInvoiceId) ?? filteredInvoices[0] ?? purchaseInvoices[0]
  const selectedVoucher = filteredVouchers.find((row) => row.voucherId === selectedVoucherId) ?? filteredVouchers[0] ?? transferVouchers[0]

  React.useEffect(() => {
    if (filteredInvoices.length === 0) return
    if (!filteredInvoices.find((row) => row.invoiceId === selectedInvoiceId)) {
      setSelectedInvoiceId(filteredInvoices[0].invoiceId)
    }
  }, [filteredInvoices, selectedInvoiceId])

  React.useEffect(() => {
    if (filteredVouchers.length === 0) return
    if (!filteredVouchers.find((row) => row.voucherId === selectedVoucherId)) {
      setSelectedVoucherId(filteredVouchers[0].voucherId)
    }
  }, [filteredVouchers, selectedVoucherId])

  React.useEffect(() => {
    setDocTypeFilter("all")
    setStatusFilter("all")
    setPushFilter("all")
  }, [tab])

  const pushFailures = financialPushLogs.filter((row) => row.pushStatus === "Failed").length
  const overdueInvoices = purchaseInvoices.filter((row) => row.paymentStatus === "Overdue").length
  const outstandingAP = purchaseInvoices.reduce((sum, row) => sum + Math.max(0, row.outstandingAmount), 0)
  const transferVoucherTotal = transferVouchers.reduce((sum, row) => sum + row.totalAmount, 0)

  function dateLabel() {
    if (!dateRange?.from) return t("Any date", "أي تاريخ")
    if (dateRange.from && !dateRange.to) return formatDateLabel(dateRange.from, isRtl)
    return `${formatDateLabel(dateRange.from, isRtl)} → ${formatDateLabel(dateRange.to, isRtl)}`
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20 text-blue-700 dark:text-blue-400">
            <FileText className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Documents & Finance Status", "المستندات وحالة الدفع المالي")}
              </h1>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                {t("Inventory Manager view", "عرض مدير المخزون")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Review operational documents and check finance push status across all inventory activity.",
                "راجع المستندات التشغيلية وحالة الدفع المالي لجميع أنشطة المخزون.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Inventory", "العودة إلى المخزون")}
            </a>
          </Button>
          <Button variant="outline" size="sm">
            <FileSpreadsheet className="size-3.5" />
            {t("Export Excel", "تصدير Excel")}
          </Button>
          <Button size="sm">
            <Download className="size-3.5" />
            {t("Export PDF", "تصدير PDF")}
          </Button>
        </div>
      </div>

      {pushFailures > 0 && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("Finance push failure", "فشل الدفع المالي")}</AlertTitle>
          <AlertDescription>
            {t(
              `${pushFailures} record${pushFailures === 1 ? "" : "s"} failed to push to finance — open the Financial Push Log tab to review and retry.`,
              `فشل ترحيل ${pushFailures} سجل إلى المالية — افتح سجل الدفع المالي للمراجعة وإعادة المحاولة.`,
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-400">
                <Building2 className="size-3.5" />
              </span>
              <p className="text-xs text-muted-foreground">{t("Outstanding AP", "ذمم دائنة مستحقة")}</p>
            </div>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{formatMoney(outstandingAP)}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {t(`${overdueInvoices} overdue`, `${overdueInvoices} متأخر`)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-400">
                <Send className="size-3.5" />
              </span>
              <p className="text-xs text-muted-foreground">{t("TransferVoucher total", "إجمالي سندات التحويل")}</p>
            </div>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{formatMoney(transferVoucherTotal)}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("Internal / COGS", "داخلي / تكلفة البضاعة")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-yellow-500/10 text-yellow-700 dark:text-yellow-400">
                <Truck className="size-3.5" />
              </span>
              <p className="text-xs text-muted-foreground">{t("Open delivery ledgers", "دفاتر تسليم مفتوحة")}</p>
            </div>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">
              {deliveryLedgers.filter((row) => row.status !== "Closed" && row.status !== "Reconciled").length}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("Includes variance and partial", "تشمل الانحراف والجزئي")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-red-500/10 text-red-700 dark:text-red-400">
                <AlertCircle className="size-3.5" />
              </span>
              <p className="text-xs text-muted-foreground">{t("Finance push failures", "فشل الدفع المالي")}</p>
            </div>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">
              {pushFailures}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">{t("See Push Log tab", "انظر سجل الدفع")}</p>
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
            {t("Search and filter operational documents and finance push records.", "ابحث وصفِّ المستندات التشغيلية وسجلات الدفع المالي.")}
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
                  placeholder={t("Document ID, supplier, SKU, …", "رقم المستند، المورد، الصنف،…")}
                  className="ps-8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Date range", "نطاق التاريخ")}</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start font-normal">
                    <Clock className="size-3.5" />
                    <span className="truncate">{dateLabel()}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0">
                  <CalendarComponent
                    mode="range"
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={isRtl ? 1 : 2}
                  />
                  <div className="flex justify-end gap-2 border-t border-border p-2">
                    <Button variant="ghost" size="sm" onClick={() => setDateRange(undefined)}>
                      {t("Clear", "مسح")}
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Type", "النوع")}</Label>
              <Select value={docTypeFilter} onValueChange={setDocTypeFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All types", "كل الأنواع")}</SelectItem>
                  {tab === "invoices" && (
                    <>
                      <SelectItem value="Standard">{t("Standard", "قياسي")}</SelectItem>
                      <SelectItem value="Credit Note">{t("Credit Note", "إشعار دائن")}</SelectItem>
                      <SelectItem value="Debit Note">{t("Debit Note", "إشعار مدين")}</SelectItem>
                    </>
                  )}
                  {tab === "vouchers" && (
                    <>
                      <SelectItem value="Kitchen Dispatch">{t("Kitchen Dispatch", "صرف المطبخ")}</SelectItem>
                      <SelectItem value="Branch Dispatch">{t("Branch Dispatch", "صرف الفرع")}</SelectItem>
                      <SelectItem value="Employee Consumption">{t("Employee Consumption", "استهلاك الموظفين")}</SelectItem>
                      <SelectItem value="Adjustment">{t("Adjustment", "تسوية")}</SelectItem>
                    </>
                  )}
                  {tab === "movements" && (
                    <>
                      <SelectItem value="GOODS_RECEIPT">{t("Goods Receipt", "استلام بضاعة")}</SelectItem>
                      <SelectItem value="KITCHEN_DISPATCH">{t("Kitchen Dispatch", "صرف المطبخ")}</SelectItem>
                      <SelectItem value="BRANCH_DISPATCH">{t("Branch Dispatch", "صرف الفرع")}</SelectItem>
                      <SelectItem value="EMPLOYEE_CONSUMPTION">{t("Employee Consumption", "استهلاك الموظفين")}</SelectItem>
                      <SelectItem value="ADJUSTMENT">{t("Adjustment", "تسوية")}</SelectItem>
                    </>
                  )}
                  {tab === "ledgers" && (
                    <>
                      <SelectItem value="Kitchen">{t("Kitchen", "مطبخ")}</SelectItem>
                      <SelectItem value="Branch">{t("Branch", "فرع")}</SelectItem>
                    </>
                  )}
                  {tab === "push-log" && (
                    <>
                      <SelectItem value="PurchaseInvoice">{t("PurchaseInvoice", "فاتورة شراء")}</SelectItem>
                      <SelectItem value="TransferVoucher">{t("TransferVoucher", "سند تحويل")}</SelectItem>
                      <SelectItem value="StockMovement">{t("StockMovement", "حركة مخزون")}</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{tab === "push-log" ? t("Push status", "حالة الدفع") : t("Status", "الحالة")}</Label>
              {tab === "push-log" ? (
                <Select value={pushFilter} onValueChange={(value) => setPushFilter(value as FinancePushStatus | "all")}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("All", "الكل")}</SelectItem>
                    <SelectItem value="Pushed">{t("Success", "نجاح")}</SelectItem>
                    <SelectItem value="Failed">{t("Failed", "فشل")}</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("All statuses", "كل الحالات")}</SelectItem>
                    {(tab === "invoices") && (
                      <>
                        <SelectItem value="Paid">{t("Paid", "مدفوع")}</SelectItem>
                        <SelectItem value="Partially paid">{t("Partially paid", "مدفوع جزئيا")}</SelectItem>
                        <SelectItem value="Overdue">{t("Overdue", "متأخر")}</SelectItem>
                        <SelectItem value="Posted">{t("Posted", "مرحل")}</SelectItem>
                      </>
                    )}
                    {(tab === "vouchers" || tab === "movements") && (
                      <>
                        <SelectItem value="Posted">{t("Posted", "مرحل")}</SelectItem>
                        <SelectItem value="Open">{t("Open", "مفتوح")}</SelectItem>
                        <SelectItem value="Variance">{t("Variance", "انحراف")}</SelectItem>
                      </>
                    )}
                    {tab === "ledgers" && (
                      <>
                        <SelectItem value="Open balance">{t("Open balance", "رصيد مفتوح")}</SelectItem>
                        <SelectItem value="Variance">{t("Variance", "انحراف")}</SelectItem>
                        <SelectItem value="Closed">{t("Closed", "مغلق")}</SelectItem>
                        <SelectItem value="Reconciled">{t("Reconciled", "متطابق")}</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          {(tab === "invoices" || tab === "vouchers") && (
            <>
              <Separator />
              <div className="space-y-1.5 md:max-w-xs">
                <Label className="text-xs">{t("Finance push status", "حالة الدفع المالي")}</Label>
                <Select value={pushFilter} onValueChange={(value) => setPushFilter(value as FinancePushStatus | "all")}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("All", "الكل")}</SelectItem>
                    <SelectItem value="Pushed">{t("Pushed", "تم الترحيل")}</SelectItem>
                    <SelectItem value="Pending">{t("Pending", "بانتظار")}</SelectItem>
                    <SelectItem value="Failed">{t("Failed", "فشل")}</SelectItem>
                    <SelectItem value="Not applicable">{t("Not applicable", "غير منطبق")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
        <TabsList className="flex h-auto w-full flex-wrap gap-1 bg-muted/40 p-1">
          <TabsTrigger value="invoices" className="gap-1.5">
            <Building2 className="size-3.5" />
            <span>{t("PurchaseInvoices", "فواتير الشراء")}</span>
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{purchaseInvoices.length}</span>
          </TabsTrigger>
          <TabsTrigger value="vouchers" className="gap-1.5">
            <Send className="size-3.5" />
            <span>{t("TransferVouchers", "سندات التحويل")}</span>
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{transferVouchers.length}</span>
          </TabsTrigger>
          <TabsTrigger value="movements" className="gap-1.5">
            <PackageSearch className="size-3.5" />
            <span>{t("StockMovements", "حركات المخزون")}</span>
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{stockMovements.length}</span>
          </TabsTrigger>
          <TabsTrigger value="ledgers" className="gap-1.5">
            <BookOpen className="size-3.5" />
            <span>{t("DeliveryLedgers", "دفاتر التسليم")}</span>
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{deliveryLedgers.length}</span>
          </TabsTrigger>
          <TabsTrigger value="push-log" className="gap-1.5">
            <ReceiptText className="size-3.5" />
            <span>{t("FinancialPushLog", "سجل الدفع المالي")}</span>
            {pushFailures > 0 && (
              <span className="rounded-full bg-red-500/15 px-1.5 text-[10px] font-semibold text-red-700 dark:text-red-400">
                {pushFailures}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* PurchaseInvoices */}
        <TabsContent value="invoices" className="mt-4 space-y-4">
          <Alert className="border-blue-500/30 bg-blue-500/[0.06] text-blue-800 dark:text-blue-300">
            <Building2 className="size-4" />
            <AlertTitle>{t("Supplier / Accounts Payable documents", "مستندات الموردين / الحسابات الدائنة")}</AlertTitle>
            <AlertDescription>
              {t(
                "PurchaseInvoice is the supplier-facing AP document. It triggers a finance push to record the liability.",
                "فاتورة الشراء هي مستند الحسابات الدائنة من المورد. تشغل عملية الدفع المالي لتسجيل الالتزام.",
              )}
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            <Card className="border-blue-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Building2 className="size-4 text-blue-700 dark:text-blue-400" />
                  {t("PurchaseInvoices", "فواتير الشراء")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t(
                    `Showing ${filteredInvoices.length} of ${purchaseInvoices.length} invoices.`,
                    `عرض ${filteredInvoices.length} من ${purchaseInvoices.length} فاتورة.`,
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-32 ps-4">{t("Document ID", "رقم المستند")}</TableHead>
                        <TableHead className="min-w-36">{t("Invoice number", "رقم الفاتورة")}</TableHead>
                        <TableHead className="min-w-40">{t("Supplier", "المورد")}</TableHead>
                        <TableHead className="min-w-44">{t("SKU / summary", "الصنف / الملخص")}</TableHead>
                        <TableHead className="min-w-32">{t("Total amount", "الإجمالي")}</TableHead>
                        <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                        <TableHead className="min-w-32">{t("Pushed to Finance", "الدفع المالي")}</TableHead>
                        <TableHead className="min-w-28">{t("Created date", "تاريخ الإنشاء")}</TableHead>
                        <TableHead className="sticky end-0 z-20 min-w-60 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          {t("Actions", "الإجراءات")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredInvoices.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                            {t("No invoices match the current filters.", "لا توجد فواتير مطابقة للفلاتر.")}
                          </TableCell>
                        </TableRow>
                      )}
                      {filteredInvoices.map((row) => {
                        const isSelected = selectedInvoice?.invoiceId === row.invoiceId
                        const isFailed = row.financePushStatus === "Failed"
                        return (
                          <TableRow
                            key={row.invoiceId}
                            onClick={() => setSelectedInvoiceId(row.invoiceId)}
                            className={cn(
                              "cursor-pointer",
                              isFailed && "bg-red-500/[0.04] hover:bg-red-500/[0.07]",
                              isSelected && "ring-1 ring-inset ring-blue-500/40",
                            )}
                          >
                            <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.invoiceId}</TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">{row.invoiceNumber}</TableCell>
                            <TableCell>{row.supplier}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{row.movementSummary}</TableCell>
                            <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(row.totalAmount)}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                                {row.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("h-5 text-[10px]", pushStatusBadgeClass(row.financePushStatus))}>
                                {row.financePushStatus}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-[11px] text-muted-foreground">{row.documentDate}</TableCell>
                            <TableCell
                              className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <div className="flex min-w-max items-center gap-1.5">
                                <Button size="xs" variant="outline" className="gap-1" asChild>
                                  <a href="/dashboard/inventory/goods-receipts/saved">
                                    <ExternalLink className="size-3" />
                                    {t("View", "عرض")}
                                  </a>
                                </Button>
                                {row.attachment && (
                                  <Button size="icon-xs" variant="outline" aria-label={t("Download attachment", "تحميل المرفق")}>
                                    <Paperclip className="size-3" />
                                  </Button>
                                )}
                                <Button size="icon-xs" variant="outline" aria-label={t("Export PDF", "تصدير PDF")}>
                                  <Download className="size-3" />
                                </Button>
                                {isFailed && (
                                  <Button size="xs" variant="destructive" className="gap-1">
                                    <RefreshCcw className="size-3" />
                                    {t("Retry push", "إعادة الترحيل")}
                                  </Button>
                                )}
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

            {/* Invoice detail panel */}
            <div className="space-y-4">
              {selectedInvoice ? (
                <Card className="border-blue-500/20 xl:sticky xl:top-20">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                          <Building2 className="size-4 text-blue-700 dark:text-blue-400" />
                          {t("PurchaseInvoice", "فاتورة الشراء")}
                        </CardTitle>
                        <CardDescription className="mt-1 text-xs">
                          <span className="font-mono font-semibold">{selectedInvoice.invoiceNumber}</span> · {selectedInvoice.invoiceId}
                        </CardDescription>
                      </div>
                      <Badge variant="outline" className={cn("h-5 text-[10px]", pushStatusBadgeClass(selectedInvoice.financePushStatus))}>
                        {selectedInvoice.financePushStatus}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <Metric icon={Building2} label={t("Supplier", "المورد")} value={selectedInvoice.supplier} tone="info" />
                      <Metric icon={FileText} label={t("Invoice type", "نوع الفاتورة")} value={selectedInvoice.invoiceType} />
                      <Metric icon={Wallet} label={t("Tax status", "حالة الضريبة")} value={selectedInvoice.taxStatus} />
                      <Metric icon={Clock} label={t("Payment terms", "شروط الدفع")} value={selectedInvoice.paymentTerms} />
                      <Metric icon={Clock} label={t("Document date", "تاريخ المستند")} value={selectedInvoice.documentDate} />
                      <Metric
                        icon={Clock}
                        label={t("Due date", "تاريخ الاستحقاق")}
                        value={selectedInvoice.dueDate}
                        tone={selectedInvoice.paymentStatus === "Overdue" ? "danger" : "default"}
                      />
                    </div>

                    <Separator />

                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <Metric icon={Wallet} label={t("Total amount", "الإجمالي")} value={formatMoney(selectedInvoice.totalAmount)} />
                      <Metric icon={CheckCircle2} label={t("Paid amount", "المدفوع")} value={formatMoney(selectedInvoice.paidAmount)} tone="success" />
                      <Metric
                        icon={AlertCircle}
                        label={t("Outstanding", "المستحق")}
                        value={formatMoney(selectedInvoice.outstandingAmount)}
                        tone={selectedInvoice.outstandingAmount > 0 ? "warning" : "default"}
                      />
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <Metric
                        icon={Wallet}
                        label={t("Payment status", "حالة الدفع")}
                        value={selectedInvoice.paymentStatus}
                        tone={
                          selectedInvoice.paymentStatus === "Paid"
                            ? "success"
                            : selectedInvoice.paymentStatus === "Overdue"
                              ? "danger"
                              : "warning"
                        }
                      />
                      <Metric
                        icon={Paperclip}
                        label={t("Attachment", "المرفق")}
                        value={selectedInvoice.attachment ?? t("None", "بدون")}
                      />
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button className="gap-1.5" asChild>
                        <a href="/dashboard/inventory/goods-receipts/saved">
                          <ExternalLink className="size-3.5" />
                          {t("View document", "عرض المستند")}
                        </a>
                      </Button>
                      <Button variant="outline" className="gap-1.5" disabled={!selectedInvoice.attachment}>
                        <Paperclip className="size-3.5" />
                        {t("Download attachment", "تحميل المرفق")}
                      </Button>
                      <Button variant="outline" className="gap-1.5">
                        <Download className="size-3.5" />
                        {t("Export PDF", "تصدير PDF")}
                      </Button>
                      <Button variant="outline" className="gap-1.5">
                        <FileSpreadsheet className="size-3.5" />
                        {t("Export Excel", "تصدير Excel")}
                      </Button>
                      <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
                        <a href="/dashboard/inventory/goods-receipts/saved">
                          <PackageSearch className="size-3.5" />
                          {t("Open related stock movement", "فتح حركة المخزون المرتبطة")}
                        </a>
                      </Button>
                      {selectedInvoice.financePushStatus === "Failed" && (
                        <Button variant="destructive" className="gap-1.5 sm:col-span-2">
                          <RefreshCcw className="size-3.5" />
                          {t("Retry finance push", "إعادة الدفع المالي")}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="xl:sticky xl:top-20">
                  <CardContent className="p-6 text-center text-xs text-muted-foreground">
                    {t("Select an invoice to see details.", "اختر فاتورة لعرض التفاصيل.")}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* TransferVouchers */}
        <TabsContent value="vouchers" className="mt-4 space-y-4">
          <Alert className="border-purple-500/30 bg-purple-500/[0.06] text-purple-800 dark:text-purple-300">
            <Send className="size-4" />
            <AlertTitle>{t("Internal / COGS documents", "مستندات داخلية / تكلفة البضاعة")}</AlertTitle>
            <AlertDescription>
              {t(
                "TransferVoucher is an internal stock movement / COGS document. It moves cost between locations and posts to COGS on consumption.",
                "سند التحويل هو مستند حركة مخزون داخلي / تكلفة بضاعة. ينقل التكلفة بين المواقع ويرحلها إلى تكلفة البضاعة عند الاستهلاك.",
              )}
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            <Card className="border-purple-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Send className="size-4 text-purple-700 dark:text-purple-400" />
                  {t("TransferVouchers", "سندات التحويل")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {t(
                    `Showing ${filteredVouchers.length} of ${transferVouchers.length} vouchers.`,
                    `عرض ${filteredVouchers.length} من ${transferVouchers.length} سند.`,
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="min-w-32 ps-4">{t("Document ID", "رقم المستند")}</TableHead>
                        <TableHead className="min-w-40">{t("Voucher number", "رقم السند")}</TableHead>
                        <TableHead className="min-w-36">{t("Source", "المصدر")}</TableHead>
                        <TableHead className="min-w-36">{t("Destination", "الوجهة")}</TableHead>
                        <TableHead className="min-w-44">{t("Movement summary", "ملخص الحركة")}</TableHead>
                        <TableHead className="min-w-32">{t("Total amount", "الإجمالي")}</TableHead>
                        <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                        <TableHead className="min-w-32">{t("Pushed to Finance", "الدفع المالي")}</TableHead>
                        <TableHead className="min-w-28">{t("Created date", "تاريخ الإنشاء")}</TableHead>
                        <TableHead className="sticky end-0 z-20 min-w-52 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          {t("Actions", "الإجراءات")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredVouchers.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={10} className="py-10 text-center text-xs text-muted-foreground">
                            {t("No vouchers match the current filters.", "لا توجد سندات مطابقة للفلاتر.")}
                          </TableCell>
                        </TableRow>
                      )}
                      {filteredVouchers.map((row) => {
                        const isSelected = selectedVoucher?.voucherId === row.voucherId
                        const isFailed = row.financePushStatus === "Failed"
                        return (
                          <TableRow
                            key={row.voucherId}
                            onClick={() => setSelectedVoucherId(row.voucherId)}
                            className={cn(
                              "cursor-pointer",
                              isFailed && "bg-red-500/[0.04] hover:bg-red-500/[0.07]",
                              isSelected && "ring-1 ring-inset ring-purple-500/40",
                            )}
                          >
                            <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.voucherId}</TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">{row.voucherNumber}</TableCell>
                            <TableCell className="text-xs">{row.sourceLocation}</TableCell>
                            <TableCell className="text-xs">{row.destinationLocation}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{row.movementSummary}</TableCell>
                            <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(row.totalAmount)}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                                {row.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("h-5 text-[10px]", pushStatusBadgeClass(row.financePushStatus))}>
                                {row.financePushStatus}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-[11px] text-muted-foreground">{row.documentDate}</TableCell>
                            <TableCell
                              className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <div className="flex min-w-max items-center gap-1.5">
                                <Button size="xs" variant="outline" className="gap-1" asChild>
                                  <a href="/dashboard/inventory/kitchen-dispatch-queue/dispatch-result">
                                    <ExternalLink className="size-3" />
                                    {t("View", "عرض")}
                                  </a>
                                </Button>
                                <Button size="icon-xs" variant="outline" aria-label={t("Open delivery ledger", "فتح دفتر التسليم")} onClick={() => setTab("ledgers")}>
                                  <BookOpen className="size-3" />
                                </Button>
                                <Button size="icon-xs" variant="outline" aria-label={t("Export PDF", "تصدير PDF")}>
                                  <Download className="size-3" />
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

            {/* Voucher detail */}
            <div className="space-y-4">
              {selectedVoucher ? (
                <Card className="border-purple-500/20 xl:sticky xl:top-20">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                          <Send className="size-4 text-purple-700 dark:text-purple-400" />
                          {t("TransferVoucher", "سند التحويل")}
                        </CardTitle>
                        <CardDescription className="mt-1 text-xs">
                          <span className="font-mono font-semibold">{selectedVoucher.voucherNumber}</span> · {selectedVoucher.voucherId}
                        </CardDescription>
                      </div>
                      <Badge variant="outline" className={cn("h-5 text-[10px]", pushStatusBadgeClass(selectedVoucher.financePushStatus))}>
                        {selectedVoucher.financePushStatus}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <Metric icon={ReceiptText} label={t("Voucher number", "رقم السند")} value={selectedVoucher.voucherNumber} tone="info" />
                      <Metric icon={Send} label={t("Reason", "السبب")} value={selectedVoucher.reason} />
                      <Metric icon={Building2} label={t("Source location", "المصدر")} value={selectedVoucher.sourceLocation} />
                      <Metric icon={Truck} label={t("Destination location", "الوجهة")} value={selectedVoucher.destinationLocation} />
                      <Metric icon={Wallet} label={t("Total amount", "الإجمالي")} value={formatMoney(selectedVoucher.totalAmount)} />
                      <Metric icon={Clock} label={t("Document date", "تاريخ المستند")} value={selectedVoucher.documentDate} />
                    </div>

                    <Separator />

                    <div>
                      <p className="text-xs text-muted-foreground">{t("Stock movement IDs", "أرقام حركات المخزون")}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {selectedVoucher.stockMovementIds.map((id) => (
                          <Badge key={id} variant="outline" className="h-5 font-mono text-[10px]">
                            <PackageSearch className="me-1 size-3" />
                            {id}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button className="gap-1.5" asChild>
                        <a href="/dashboard/inventory/kitchen-dispatch-queue/dispatch-result">
                          <ExternalLink className="size-3.5" />
                          {t("View document", "عرض المستند")}
                        </a>
                      </Button>
                      <Button variant="outline" className="gap-1.5" onClick={() => setTab("movements")}>
                        <PackageSearch className="size-3.5" />
                        {t("Open related stock movement", "فتح حركة المخزون المرتبطة")}
                      </Button>
                      <Button variant="outline" className="gap-1.5" onClick={() => setTab("ledgers")}>
                        <BookOpen className="size-3.5" />
                        {t("Open delivery ledger", "فتح دفتر التسليم")}
                      </Button>
                      <Button variant="outline" className="gap-1.5">
                        <Download className="size-3.5" />
                        {t("Export PDF", "تصدير PDF")}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="xl:sticky xl:top-20">
                  <CardContent className="p-6 text-center text-xs text-muted-foreground">
                    {t("Select a voucher to see details.", "اختر سندا لعرض التفاصيل.")}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* StockMovements */}
        <TabsContent value="movements" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageSearch className="size-4 text-muted-foreground" />
                {t("StockMovements", "حركات المخزون")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  `Showing ${filteredMovements.length} of ${stockMovements.length} movements across all sources.`,
                  `عرض ${filteredMovements.length} من ${stockMovements.length} حركة من جميع المصادر.`,
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-28 ps-4">{t("Document ID", "رقم المستند")}</TableHead>
                      <TableHead className="min-w-40">{t("Movement type", "نوع الحركة")}</TableHead>
                      <TableHead className="min-w-48">{t("SKU / batch", "الصنف / الدفعة")}</TableHead>
                      <TableHead className="min-w-32">{t("Quantity", "الكمية")}</TableHead>
                      <TableHead className="min-w-36">{t("From", "من")}</TableHead>
                      <TableHead className="min-w-36">{t("To", "إلى")}</TableHead>
                      <TableHead className="min-w-32">{t("Total cost", "إجمالي التكلفة")}</TableHead>
                      <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                      <TableHead className="min-w-32">{t("Linked", "مرتبط بـ")}</TableHead>
                      <TableHead className="min-w-36">{t("Created", "تاريخ الإنشاء")}</TableHead>
                      <TableHead className="sticky end-0 z-20 min-w-40 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                        {t("Actions", "الإجراءات")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMovements.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={11} className="py-10 text-center text-xs text-muted-foreground">
                          {t("No movements match the current filters.", "لا توجد حركات مطابقة للفلاتر.")}
                        </TableCell>
                      </TableRow>
                    )}
                    {filteredMovements.map((row) => (
                      <TableRow key={row.movementId}>
                        <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.movementId}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="h-5 text-[10px]">
                            {row.movementType}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-start gap-2">
                            <PackageSearch className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-foreground">{row.sku}</p>
                              {row.batchId && <p className="mt-0.5 text-[11px] text-muted-foreground">{row.batchId}</p>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(row.quantityGrams)}</TableCell>
                        <TableCell className="text-xs">{row.fromLocation}</TableCell>
                        <TableCell className="text-xs">{row.toLocation}</TableCell>
                        <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(row.totalCost)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                            {row.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-[11px] font-semibold">{row.linkedDocument}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{row.createdAt}</TableCell>
                        <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                          <Button size="xs" variant="outline" className="gap-1" asChild>
                            <a href={row.linkedDocumentHref}>
                              <ArrowUpRight className="size-3" />
                              {t("Open linked", "فتح المرتبط")}
                            </a>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* DeliveryLedgers */}
        <TabsContent value="ledgers" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <BookOpen className="size-4 text-muted-foreground" />
                {t("DeliveryLedgers", "دفاتر التسليم")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  `Showing ${filteredLedgers.length} of ${deliveryLedgers.length} ledgers.`,
                  `عرض ${filteredLedgers.length} من ${deliveryLedgers.length} دفتر.`,
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-28 ps-4">{t("Document ID", "رقم المستند")}</TableHead>
                      <TableHead className="min-w-28">{t("Request ID", "رقم الطلب")}</TableHead>
                      <TableHead className="min-w-32">{t("Type", "النوع")}</TableHead>
                      <TableHead className="min-w-40">{t("Destination", "الوجهة")}</TableHead>
                      <TableHead className="min-w-32">{t("Approved", "المعتمد")}</TableHead>
                      <TableHead className="min-w-32">{t("Dispatched", "المصروف")}</TableHead>
                      <TableHead className="min-w-32">{t("Received", "المستلم")}</TableHead>
                      <TableHead className="min-w-32">{t("Remaining", "المتبقي")}</TableHead>
                      <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                      <TableHead className="min-w-36">{t("Last update", "آخر تحديث")}</TableHead>
                      <TableHead className="sticky end-0 z-20 min-w-44 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                        {t("Actions", "الإجراءات")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLedgers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={11} className="py-10 text-center text-xs text-muted-foreground">
                          {t("No ledgers match the current filters.", "لا توجد دفاتر مطابقة للفلاتر.")}
                        </TableCell>
                      </TableRow>
                    )}
                    {filteredLedgers.map((row) => {
                      const isOpen = row.status !== "Closed" && row.status !== "Reconciled"
                      return (
                        <TableRow key={row.ledgerId} className={cn(row.status === "Variance" && "bg-red-500/[0.04] hover:bg-red-500/[0.07]")}>
                          <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.ledgerId}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{row.requestId}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="h-5 text-[10px]">
                              {row.classification}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs">{row.destination}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(row.approvedQuantityGrams)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatGrams(row.dispatchedQuantityGrams)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{formatGrams(row.receivedQuantityGrams)}</TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                "rounded-md px-2 py-1 font-mono text-xs font-semibold tabular-nums",
                                row.remainingBalanceGrams > 0 ? "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400" : "bg-green-500/10 text-green-700 dark:text-green-400",
                              )}
                            >
                              {formatGrams(row.remainingBalanceGrams)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
                              {row.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-[11px] text-muted-foreground">{row.lastUpdate}</TableCell>
                          <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                            <div className="flex min-w-max items-center gap-1.5">
                              <Button size="xs" variant="outline" className="gap-1" asChild>
                                <a href={row.classification === "Kitchen" ? "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result" : "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result"}>
                                  <ExternalLink className="size-3" />
                                  {t("Open", "فتح")}
                                </a>
                              </Button>
                              {isOpen && (
                                <Button size="icon-xs" variant="outline" aria-label={t("Reconcile", "تسوية")}>
                                  <ClipboardCheck className="size-3" />
                                </Button>
                              )}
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
        </TabsContent>

        {/* FinancialPushLog */}
        <TabsContent value="push-log" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ReceiptText className="size-4 text-muted-foreground" />
                {t("FinancialPushLog", "سجل الدفع المالي")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  `Showing ${filteredPushLogs.length} of ${financialPushLogs.length} push records. Failed pushes are highlighted.`,
                  `عرض ${filteredPushLogs.length} من ${financialPushLogs.length} سجل ترحيل. الترحيلات الفاشلة مميزة.`,
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-28 ps-4">{t("Log ID", "رقم السجل")}</TableHead>
                      <TableHead className="min-w-40">{t("Record type", "نوع السجل")}</TableHead>
                      <TableHead className="min-w-32">{t("Record ID", "رقم السجل")}</TableHead>
                      <TableHead className="min-w-32">{t("Amount", "المبلغ")}</TableHead>
                      <TableHead className="min-w-28">{t("Push status", "حالة الدفع")}</TableHead>
                      <TableHead className="min-w-24">{t("Retry count", "المحاولات")}</TableHead>
                      <TableHead className="min-w-72">{t("Error message", "رسالة الخطأ")}</TableHead>
                      <TableHead className="min-w-36">{t("Pushed at", "وقت الترحيل")}</TableHead>
                      <TableHead className="sticky end-0 z-20 min-w-48 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                        {t("Actions", "الإجراءات")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPushLogs.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                          {t("No push records match the current filters.", "لا توجد سجلات مطابقة للفلاتر.")}
                        </TableCell>
                      </TableRow>
                    )}
                    {filteredPushLogs.map((row) => {
                      const isFailed = row.pushStatus === "Failed"
                      return (
                        <TableRow key={row.logId} className={cn(isFailed && "bg-red-500/[0.04] hover:bg-red-500/[0.07]")}>
                          <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.logId}</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                "h-5 text-[10px]",
                                row.recordType === "PurchaseInvoice" && "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
                                row.recordType === "TransferVoucher" && "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-400",
                                row.recordType === "StockMovement" && "border-border bg-muted text-muted-foreground",
                              )}
                            >
                              {row.recordType}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{row.recordId}</TableCell>
                          <TableCell className="font-mono text-xs font-semibold tabular-nums">{formatMoney(row.amount)}</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                "h-5 text-[10px]",
                                isFailed
                                  ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                                  : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                              )}
                            >
                              {isFailed ? (
                                <span className="inline-flex items-center gap-1">
                                  <XCircle className="size-3" />
                                  {t("Failed", "فشل")}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1">
                                  <CheckCircle2 className="size-3" />
                                  {t("Success", "نجاح")}
                                </span>
                              )}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{row.retryCount}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{row.errorMessage ?? "—"}</TableCell>
                          <TableCell className="font-mono text-[11px] text-muted-foreground">{row.pushedAt}</TableCell>
                          <TableCell className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                            <div className="flex min-w-max items-center gap-1.5">
                              <Button size="xs" variant="outline" className="gap-1" asChild>
                                <a href={row.linkedHref}>
                                  <ExternalLink className="size-3" />
                                  {t("Open", "فتح")}
                                </a>
                              </Button>
                              {isFailed && (
                                <Button size="xs" variant="destructive" className="gap-1">
                                  <RefreshCcw className="size-3" />
                                  {t("Retry", "إعادة")}
                                </Button>
                              )}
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
        </TabsContent>
      </Tabs>
    </div>
  )
}
