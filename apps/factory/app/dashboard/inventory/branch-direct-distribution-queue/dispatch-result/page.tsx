"use client"

import * as React from "react"
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  FileWarning,
  PackageCheck,
  Plus,
  ReceiptText,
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
  Separator,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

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

const fallbackResult: BranchDispatchResult = {
  status: "DISPATCHED",
  branchRequestId: "BR-1816",
  branchName: "Riyadh Olaya",
  sku: "Premium Spice Box",
  dispatchedQuantityGrams: 12000,
  dispatchedBy: "Khalifa",
  dispatchedAt: "2026-05-25 13:14",
  packageCourierNote: "Courier: internal fleet / handoff to branch receiver",
  packageCount: 4,
  branchConfirmationStatus: "Waiting confirmation",
  receivedQuantityGrams: null,
  discrepancyQuantityGrams: null,
  deliveryStatus: "Waiting confirmation",
  lastUpdatedTime: "2026-05-25 13:14",
  systemRecords: {
    branchDeliveryRecord: "BD-BR-1816-DEMO",
    requestLineStatus: "DISPATCHED",
    transferVoucherLinked: "TV-1841",
    realtimeTrackingUpdate: "Sent to branch tracking channel",
  },
  warnings: {
    waitingBranchConfirmation: true,
    partialDispatch: false,
    mismatchDiscrepancy: false,
  },
}

function formatGrams(value: number | null) {
  if (value === null) return "-"
  return `${new Intl.NumberFormat("en-US").format(Math.round(value))} g`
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

function RecordRow({ label, value, icon: Icon }: { label: string; value: string; icon: React.ElementType }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 break-words font-mono text-xs text-muted-foreground">{value}</p>
      </div>
    </div>
  )
}

export default function BranchDispatchResultPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)
  const [result, setResult] = React.useState<BranchDispatchResult>(fallbackResult)

  React.useEffect(() => {
    const stored = sessionStorage.getItem("maharaja_last_branch_dispatch")
    if (!stored) return

    try {
      setResult(JSON.parse(stored) as BranchDispatchResult)
    } catch {
      setResult(fallbackResult)
    }
  }, [])

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-green-500/10 ring-1 ring-green-500/20">
            <CheckCircle2 className="size-5 text-green-700 dark:text-green-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("Branch Dispatch Result", "نتيجة صرف الفرع")}
              </h1>
              <Badge variant="outline" className="border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400">
                {t("Status: DISPATCHED", "الحالة: تم الصرف")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Direct-distribution branch dispatch recorded and waiting for branch confirmation.", "تم تسجيل صرف التوزيع المباشر للفرع وبانتظار تأكيد الفرع.")}
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href="/dashboard/inventory/branch-direct-distribution-queue">
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            {t("Back to Branch Queue", "العودة إلى قائمة الفروع")}
          </a>
        </Button>
      </div>

      {result.warnings.waitingBranchConfirmation && (
        <Alert className="border-blue-500/30 bg-blue-500/[0.06] text-blue-800 dark:text-blue-300">
          <Clock className="size-4" />
          <AlertTitle>{t("Waiting branch confirmation", "بانتظار تأكيد الفرع")}</AlertTitle>
          <AlertDescription>
            {t("The branch has not confirmed receipt yet. Received and discrepancy quantities remain pending.", "لم يؤكد الفرع الاستلام بعد. كميات الاستلام والاختلاف ما زالت معلقة.")}
          </AlertDescription>
        </Alert>
      )}

      {result.warnings.partialDispatch && (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <AlertTriangle className="size-4" />
          <AlertTitle>{t("Partial dispatch", "صرف جزئي")}</AlertTitle>
          <AlertDescription>
            {t("Only part of the approved quantity was dispatched.", "تم صرف جزء فقط من الكمية المعتمدة.")}
          </AlertDescription>
        </Alert>
      )}

      {result.warnings.mismatchDiscrepancy && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <FileWarning className="size-4" />
          <AlertTitle>{t("Mismatch / discrepancy", "عدم تطابق / اختلاف")}</AlertTitle>
          <AlertDescription>
            {t("Received quantity differs from dispatched quantity.", "الكمية المستلمة تختلف عن الكمية المصروفة.")}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Truck className="size-4 text-muted-foreground" />
            {t("Dispatch Result", "نتيجة الصرف")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric icon={CheckCircle2} label={t("Status", "الحالة")} value={result.status} tone="success" />
            <Metric icon={PackageCheck} label={t("Branch request ID", "رقم طلب الفرع")} value={result.branchRequestId} />
            <Metric icon={PackageCheck} label={t("Branch name", "اسم الفرع")} value={result.branchName} />
            <Metric icon={PackageCheck} label={t("SKU", "الصنف")} value={result.sku} />
            <Metric icon={Truck} label={t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")} value={formatGrams(result.dispatchedQuantityGrams)} tone="info" />
            <Metric icon={PackageCheck} label={t("Dispatched by", "تم الصرف بواسطة")} value={result.dispatchedBy} />
            <Metric icon={Clock} label={t("Dispatched at", "وقت الصرف")} value={result.dispatchedAt} />
            <Metric icon={Truck} label={t("Package / courier note", "ملاحظة العبوات / الشحن")} value={`${result.packageCount} pkg / ${result.packageCourierNote}`} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <BookOpen className="size-4 text-muted-foreground" />
                {t("Delivery Tracking", "تتبع التسليم")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Branch receipt confirmation and discrepancy state.", "تأكيد استلام الفرع وحالة الاختلاف.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Metric icon={Clock} label={t("Branch confirmation status", "حالة تأكيد الفرع")} value={t(result.branchConfirmationStatus, "بانتظار التأكيد")} tone="warning" />
                <Metric icon={CheckCircle2} label={t("Received quantity", "الكمية المستلمة")} value={formatGrams(result.receivedQuantityGrams)} />
                <Metric icon={FileWarning} label={t("Discrepancy quantity", "كمية الاختلاف")} value={formatGrams(result.discrepancyQuantityGrams)} tone={result.discrepancyQuantityGrams ? "danger" : "default"} />
                <Metric icon={Truck} label={t("Delivery status", "حالة التسليم")} value={t(result.deliveryStatus, "بانتظار التأكيد")} tone="info" />
                <Metric icon={Clock} label={t("Last updated time", "آخر وقت تحديث")} value={result.lastUpdatedTime} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <ReceiptText className="size-4 text-muted-foreground" />
                {t("System Records", "سجلات النظام")}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2.5 md:grid-cols-2">
              <RecordRow icon={Truck} label={t("BranchDeliveryRecord created", "تم إنشاء سجل تسليم الفرع")} value={result.systemRecords.branchDeliveryRecord} />
              <RecordRow icon={PackageCheck} label={t("Request line status updated", "تم تحديث حالة سطر الطلب")} value={result.systemRecords.requestLineStatus} />
              <RecordRow icon={ReceiptText} label={t("TransferVoucher linked", "تم ربط سند التحويل")} value={result.systemRecords.transferVoucherLinked} />
              <RecordRow icon={Bell} label={t("Real-time tracking update sent", "تم إرسال تحديث تتبع فوري")} value={result.systemRecords.realtimeTrackingUpdate} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="xl:sticky xl:top-20">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageCheck className="size-4 text-muted-foreground" />
                {t("Primary Actions", "الإجراءات الأساسية")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                <a href="/dashboard/inventory/branch-direct-distribution-queue">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Back to Branch Queue", "العودة إلى قائمة الفروع")}
                </a>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                <a href={`#${result.systemRecords.branchDeliveryRecord}`}>
                  <BookOpen className="size-3.5" />
                  {t("View Delivery Record", "عرض سجل التسليم")}
                </a>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                <a href={`#${result.systemRecords.transferVoucherLinked}`}>
                  <ReceiptText className="size-3.5" />
                  {t("View TransferVoucher", "عرض سند التحويل")}
                </a>
              </Button>
              <Button
                variant="destructive"
                className="w-full justify-start gap-1.5"
                disabled={!result.warnings.mismatchDiscrepancy}
              >
                <FileWarning className="size-3.5" />
                {t("Open Discrepancy", "فتح اختلاف")}
              </Button>

              <Separator className="my-3" />

              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("Warnings", "التحذيرات")}
                </p>
                <div className="mt-3 space-y-2">
                  {[
                    [t("Waiting branch confirmation", "بانتظار تأكيد الفرع"), result.warnings.waitingBranchConfirmation, "warning"],
                    [t("Partial dispatch", "صرف جزئي"), result.warnings.partialDispatch, "warning"],
                    [t("Mismatch / discrepancy", "عدم تطابق / اختلاف"), result.warnings.mismatchDiscrepancy, "danger"],
                  ].map(([label, active, tone]) => (
                    <div key={String(label)} className="flex items-center justify-between gap-2">
                      <span className="text-xs text-foreground">{label}</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 text-[10px]",
                          active && tone === "danger" && "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
                          active && tone === "warning" && "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
                          !active && "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                        )}
                      >
                        {active ? t("Triggered", "تم التفعيل") : t("Clear", "سليم")}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
