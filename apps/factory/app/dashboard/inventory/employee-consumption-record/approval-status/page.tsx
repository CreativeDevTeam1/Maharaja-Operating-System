"use client"

import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  LayoutDashboard,
  PackageCheck,
  Plus,
  ReceiptText,
  ShieldCheck,
  UserMinus,
  XCircle,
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
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

type ConsumptionStatus = "Pending GM Approval" | "Approved" | "Rejected"

type ConsumptionResult = {
  recordId: string
  status: ConsumptionStatus
  submittedBy: string
  submittedAt: string
  decidedBy: string | null
  decisionTime: string | null
  rejectionReason: string | null
  date: string
  totalQuantity: number
  totalEstimatedCost: number
  transferVoucherId: string | null
  financialPushStatus: string
  stockMovementId: string | null
  lines: Array<{
    employeeGroup: string
    sku: string
    quantityGrams: number
    classification: "EMPLOYEE_CONSUMPTION"
    wacCost: number
    notes: string
    fefoBatch: string
  }>
}

const fallbackResult: ConsumptionResult = {
  recordId: "EC-20260525-DEMO",
  status: "Pending GM Approval",
  submittedBy: "Inventory Manager",
  submittedAt: "25/05/2026, 13:42",
  decidedBy: null,
  decisionTime: null,
  rejectionReason: null,
  date: "2026-05-25",
  totalQuantity: 1000,
  totalEstimatedCost: 4,
  transferVoucherId: "EC-TV-20260525-PENDING",
  financialPushStatus: "Not triggered until approval",
  stockMovementId: null,
  lines: [
    {
      employeeGroup: "Production Shift A",
      sku: "Staff Water 500ml",
      quantityGrams: 1000,
      classification: "EMPLOYEE_CONSUMPTION",
      wacCost: 4,
      notes: "Daily authorized staff consumption",
      fefoBatch: "EC-B-1021 / expires 2026-08-01",
    },
  ],
}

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

function StatusRecord({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 break-words text-xs text-muted-foreground">{value}</p>
      </div>
    </div>
  )
}

export default function EmployeeConsumptionApprovalStatusPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)
  const [result, setResult] = React.useState<ConsumptionResult>(fallbackResult)

  React.useEffect(() => {
    const stored = sessionStorage.getItem("maharaja_last_employee_consumption")
    if (!stored) return

    try {
      setResult(JSON.parse(stored) as ConsumptionResult)
    } catch {
      setResult(fallbackResult)
    }
  }, [])

  const isPending = result.status === "Pending GM Approval"
  const isApproved = result.status === "Approved"
  const isRejected = result.status === "Rejected"
  const statusTone = isApproved ? "success" : isRejected ? "danger" : "warning"
  const StatusIcon = isApproved ? CheckCircle2 : isRejected ? XCircle : Clock

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
              isApproved && "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400",
              isPending && "bg-yellow-500/10 text-yellow-700 ring-yellow-500/20 dark:text-yellow-400",
              isRejected && "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400",
            )}
          >
            <StatusIcon className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Employee Consumption Approval Status", "حالة اعتماد استهلاك الموظفين")}
              </h1>
              <Badge
                variant="outline"
                className={cn(
                  "border-current/30 bg-current/10",
                  isApproved && "text-green-700 dark:text-green-400",
                  isPending && "text-yellow-700 dark:text-yellow-400",
                  isRejected && "text-red-700 dark:text-red-400",
                )}
              >
                {t(`Status: ${result.status}`, `الحالة: ${result.status}`)}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Submitted employee consumption record and approval outcome.", "سجل استهلاك الموظفين المرسل ونتيجة الاعتماد.")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard">
              <LayoutDashboard className="size-3.5" />
              {t("Back to Dashboard", "العودة إلى لوحة التحكم")}
            </a>
          </Button>
          <Button size="sm" asChild>
            <a href="/dashboard/inventory/employee-consumption-record">
              <Plus className="size-3.5" />
              {t("Record Another Consumption", "تسجيل استهلاك آخر")}
            </a>
          </Button>
        </div>
      </div>

      {isPending && (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <Clock className="size-4" />
          <AlertTitle>{t("Waiting for GM approval", "بانتظار اعتماد المدير العام")}</AlertTitle>
          <AlertDescription>
            {t("No stock has been deducted yet. The General Manager must approve this record before FEFO deduction, StockMovement creation, and finance push.", "لم يتم خصم أي مخزون بعد. يجب أن يعتمد المدير العام هذا السجل قبل خصم FEFO وإنشاء حركة المخزون والدفع المالي.")}
          </AlertDescription>
        </Alert>
      )}

      {isApproved && (
        <Alert className="border-green-500/30 bg-green-500/[0.06] text-green-800 dark:text-green-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{t("Consumption approved", "تم اعتماد الاستهلاك")}</AlertTitle>
          <AlertDescription>
            {t("Stock was deducted via FEFO, StockMovement was created, TransferVoucher was generated, and the Financial Department push was triggered.", "تم خصم المخزون بواسطة FEFO، وإنشاء حركة المخزون، وتوليد سند التحويل، وتشغيل الدفع إلى الإدارة المالية.")}
          </AlertDescription>
        </Alert>
      )}

      {isRejected && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("Consumption rejected", "تم رفض الاستهلاك")}</AlertTitle>
          <AlertDescription>
            {t("Stock is unchanged. Rejection reason is mandatory and shown below.", "المخزون لم يتغير. سبب الرفض إلزامي ويظهر أدناه.")}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <UserMinus className="size-4 text-muted-foreground" />
                {t("Status Summary", "ملخص الحالة")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Metric icon={FileText} label={t("Consumption record ID", "رقم سجل الاستهلاك")} value={result.recordId} />
                <Metric icon={StatusIcon} label={t("Status", "الحالة")} value={result.status} tone={statusTone} />
                <Metric icon={UserMinus} label={t("Submitted by", "تم الإرسال بواسطة")} value={result.submittedBy} />
                <Metric icon={Clock} label={t("Submitted at", "وقت الإرسال")} value={result.submittedAt} />
                <Metric icon={ShieldCheck} label={t("Approved/rejected by", "اعتمد/رفض بواسطة")} value={result.decidedBy ?? t("Waiting", "بانتظار")} tone={isPending ? "warning" : "default"} />
                <Metric icon={Clock} label={t("Decision time", "وقت القرار")} value={result.decisionTime ?? t("Not decided", "لم يتم القرار")} tone={isPending ? "warning" : "default"} />
              </div>

              {isRejected && (
                <>
                  <Separator className="my-4" />
                  <StatusRecord
                    icon={AlertCircle}
                    label={t("Rejection reason", "سبب الرفض")}
                    value={result.rejectionReason ?? t("Missing mandatory rejection reason", "سبب الرفض الإلزامي غير مسجل")}
                  />
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageCheck className="size-4 text-muted-foreground" />
                {t("Consumption Details", "تفاصيل الاستهلاك")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Date, employee/group, SKU lines, grams, classification, WAC cost, and notes.", "التاريخ والموظف/المجموعة وأصناف SKU والجرامات والتصنيف وتكلفة WAC والملاحظات.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Metric icon={Clock} label={t("Date", "التاريخ")} value={result.date} />
                <Metric icon={PackageCheck} label={t("Total quantity", "إجمالي الكمية")} value={formatGrams(result.totalQuantity)} />
                <Metric icon={ReceiptText} label={t("Estimated or final WAC cost", "تكلفة WAC التقديرية أو النهائية")} value={formatMoney(result.totalEstimatedCost)} />
              </div>

              <div className="overflow-x-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-44 ps-4">{t("Employee / group", "الموظف / المجموعة")}</TableHead>
                      <TableHead className="min-w-44">{t("SKU", "الصنف")}</TableHead>
                      <TableHead className="min-w-36">{t("Quantity in grams", "الكمية بالجرام")}</TableHead>
                      <TableHead className="min-w-44">{t("Classification", "التصنيف")}</TableHead>
                      <TableHead className="min-w-36">{t("WAC cost", "تكلفة WAC")}</TableHead>
                      <TableHead className="min-w-52">{t("Notes", "ملاحظات")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.lines.map((line, index) => (
                      <TableRow key={`${line.employeeGroup}-${line.sku}-${index}`}>
                        <TableCell className="ps-4 text-sm font-medium">{line.employeeGroup}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{line.sku}</TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.quantityGrams)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="h-5 border-blue-500/30 bg-blue-500/10 text-[10px] text-blue-700 dark:text-blue-400">
                            {line.classification}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs tabular-nums">{formatMoney(line.wacCost)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{line.notes || "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="xl:sticky xl:top-20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ShieldCheck className="size-4 text-muted-foreground" />
                {t("System Outcome", "نتيجة النظام")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {isPending && (
                <>
                  <StatusRecord icon={Clock} label={t("Waiting state", "حالة الانتظار")} value={t("Pending General Manager decision", "بانتظار قرار المدير العام")} />
                  <StatusRecord icon={ShieldCheck} label={t("GM approval required", "اعتماد المدير العام مطلوب")} value={t("Record cannot deduct stock before approval.", "لا يمكن للسجل خصم المخزون قبل الاعتماد.")} />
                  <StatusRecord icon={PackageCheck} label={t("No stock deducted yet", "لم يتم خصم المخزون بعد")} value={t("FEFO preview remains informational.", "تظل معاينة FEFO معلوماتية فقط.")} />
                </>
              )}

              {isApproved && (
                <>
                  <StatusRecord icon={PackageCheck} label={t("Stock deducted via FEFO", "تم خصم المخزون بواسطة FEFO")} value={result.lines.map((line) => line.fefoBatch).join(", ")} />
                  <StatusRecord icon={FileText} label={t("StockMovement created", "تم إنشاء حركة مخزون")} value={result.stockMovementId ?? "SM-EC-PENDING-LINK"} />
                  <StatusRecord icon={ReceiptText} label={t("TransferVoucher generated", "تم توليد سند التحويل")} value={result.transferVoucherId ?? "EC-TV-PENDING-LINK"} />
                  <StatusRecord icon={CheckCircle2} label={t("Financial Department push status", "حالة الدفع إلى الإدارة المالية")} value={result.financialPushStatus} />
                </>
              )}

              {isRejected && (
                <>
                  <StatusRecord icon={PackageCheck} label={t("Stock unchanged", "المخزون لم يتغير")} value={t("No FEFO deduction or StockMovement was created.", "لم يتم إنشاء خصم FEFO أو حركة مخزون.")} />
                  <StatusRecord icon={AlertCircle} label={t("Mandatory rejection reason", "سبب الرفض الإلزامي")} value={result.rejectionReason ?? t("Missing", "غير مسجل")} />
                </>
              )}

              <Separator className="my-3" />

              <Button variant="outline" className="w-full gap-1.5" asChild>
                <a href="/dashboard/inventory">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Back to Employee Consumption", "العودة إلى استهلاك الموظفين")}
                </a>
              </Button>
              {isApproved && (
                <Button variant="outline" className="w-full gap-1.5">
                  <ReceiptText className="size-3.5" />
                  {t("View TransferVoucher", "عرض سند التحويل")}
                </Button>
              )}
              <Button className="w-full gap-1.5" asChild>
                <a href="/dashboard/inventory/employee-consumption-record">
                  <Plus className="size-3.5" />
                  {t("Record Another Consumption", "تسجيل استهلاك آخر")}
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
