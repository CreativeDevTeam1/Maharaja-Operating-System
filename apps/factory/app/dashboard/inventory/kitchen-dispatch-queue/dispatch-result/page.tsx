"use client"

import * as React from "react"
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  PackageCheck,
  Plus,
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
  Separator,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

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

const fallbackResult: DispatchResult = {
  dispatchStatus: "DISPATCHED",
  requestId: "KR-2031",
  kitchen: "Spices Kitchen",
  sku: "Saffron Strands",
  dispatchedQuantityGrams: 580,
  dispatchedBy: "Khalifa",
  dispatchedAt: "2026-05-25 12:24",
  remainingBalance: 0,
  deliveryLedger: {
    approvedQuantity: 900,
    cumulativeDispatched: 900,
    cumulativeReceived: 320,
    remainingBalance: 0,
    lastUpdatedTime: "2026-05-25 12:24",
    currentRequestStatus: "FULFILLED",
  },
  systemRecords: {
    kitchenDeliveryRecord: "KD-KR-2031-DEMO",
    deliveryLedgerUpdate: "DL-2208",
    requestStatusUpdate: "FULFILLED",
    realtimeNotification: "Sent to Kitchen Manager",
  },
  warnings: {
    partialDispatch: false,
    escalation48h: false,
  },
}

function formatGrams(value: number) {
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
  tone?: "default" | "success" | "warning" | "info"
}) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md",
            tone === "success" && "bg-green-500/10 text-green-700 dark:text-green-400",
            tone === "warning" && "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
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

function RecordRow({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: React.ElementType
}) {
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

export default function DispatchResultPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)
  const [result, setResult] = React.useState<DispatchResult>(fallbackResult)

  React.useEffect(() => {
    const stored = sessionStorage.getItem("maharaja_last_kitchen_dispatch")
    if (!stored) return

    try {
      setResult(JSON.parse(stored) as DispatchResult)
    } catch {
      setResult(fallbackResult)
    }
  }, [])

  function statusLabel(status: DispatchResult["deliveryLedger"]["currentRequestStatus"]) {
    if (status === "PARTIALLY_FULFILLED") return t("PARTIALLY_FULFILLED", "منفذ جزئيا")
    if (status === "FULFILLED") return t("FULFILLED", "مكتمل")
    return t("APPROVED", "معتمد")
  }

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
                {t("Kitchen Dispatch Result", "نتيجة صرف المطبخ")}
              </h1>
              <Badge variant="outline" className="border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400">
                {t("Dispatch status: DISPATCHED", "حالة الصرف: تم الصرف")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Physical dispatch recorded, delivery ledger updated, and Kitchen Manager notified.", "تم تسجيل الصرف الفعلي وتحديث دفتر التسليم وإشعار مدير المطبخ.")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory/kitchen-dispatch-queue">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Kitchen Dispatch Queue", "العودة إلى قائمة صرف المطبخ")}
            </a>
          </Button>
          <Button size="sm" asChild>
            <a href="/dashboard/inventory/kitchen-dispatch-queue/record-dispatch">
              <Plus className="size-3.5" />
              {t("Record Another Dispatch", "تسجيل صرف آخر")}
            </a>
          </Button>
        </div>
      </div>

      {result.warnings.partialDispatch && (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <AlertTriangle className="size-4" />
          <AlertTitle>{t("Partial dispatch warning", "تحذير صرف جزئي")}</AlertTitle>
          <AlertDescription>
            {t("The dispatched quantity is less than the remaining balance. The request remains partially fulfilled.", "كمية الصرف أقل من الرصيد المتبقي. سيبقى الطلب منفذا جزئيا.")}
          </AlertDescription>
        </Alert>
      )}

      {result.warnings.escalation48h && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <Clock className="size-4" />
          <AlertTitle>{t("48-hour escalation warning", "تحذير تصعيد 48 ساعة")}</AlertTitle>
          <AlertDescription>
            {t("A partial request remains open long enough to require escalation review.", "طلب جزئي ما زال مفتوحا لمدة تتطلب مراجعة تصعيد.")}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Truck className="size-4 text-muted-foreground" />
            {t("Result Summary", "ملخص النتيجة")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Confirmation of the physical dispatch event.", "تأكيد حدث الصرف الفعلي.")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric icon={CheckCircle2} label={t("Dispatch status", "حالة الصرف")} value={result.dispatchStatus} tone="success" />
            <Metric icon={ClipboardCheck} label={t("Request ID", "رقم الطلب")} value={result.requestId} />
            <Metric icon={PackageCheck} label={t("Kitchen", "المطبخ")} value={result.kitchen} />
            <Metric icon={PackageCheck} label={t("SKU", "الصنف")} value={result.sku} />
            <Metric icon={Truck} label={t("Dispatched quantity in grams", "الكمية المصروفة بالجرام")} value={formatGrams(result.dispatchedQuantityGrams)} tone="info" />
            <Metric icon={FileText} label={t("Dispatched by", "تم الصرف بواسطة")} value={result.dispatchedBy} />
            <Metric icon={Clock} label={t("Dispatched at", "وقت الصرف")} value={result.dispatchedAt} />
            <Metric icon={BookOpen} label={t("Remaining balance", "الرصيد المتبقي")} value={formatGrams(result.remainingBalance)} tone={result.remainingBalance > 0 ? "warning" : "success"} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <BookOpen className="size-4 text-muted-foreground" />
                {t("Delivery Ledger", "دفتر التسليم")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("How the request delivery ledger changed after dispatch.", "كيف تغير دفتر تسليم الطلب بعد الصرف.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Metric icon={PackageCheck} label={t("Approved quantity", "الكمية المعتمدة")} value={formatGrams(result.deliveryLedger.approvedQuantity)} />
                <Metric icon={Truck} label={t("Cumulative dispatched", "إجمالي المصروف")} value={formatGrams(result.deliveryLedger.cumulativeDispatched)} tone="info" />
                <Metric icon={CheckCircle2} label={t("Cumulative received", "إجمالي المستلم")} value={formatGrams(result.deliveryLedger.cumulativeReceived)} />
                <Metric icon={BookOpen} label={t("Remaining balance", "الرصيد المتبقي")} value={formatGrams(result.deliveryLedger.remainingBalance)} tone={result.deliveryLedger.remainingBalance > 0 ? "warning" : "success"} />
                <Metric icon={Clock} label={t("Last updated time", "آخر وقت تحديث")} value={result.deliveryLedger.lastUpdatedTime} />
                <Metric icon={ClipboardCheck} label={t("Current request status", "حالة الطلب الحالية")} value={statusLabel(result.deliveryLedger.currentRequestStatus)} tone={result.deliveryLedger.currentRequestStatus === "PARTIALLY_FULFILLED" ? "warning" : "success"} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Send className="size-4 text-muted-foreground" />
                {t("System Records Created / Updated", "سجلات النظام المنشأة / المحدثة")}
              </CardTitle>
              <CardDescription className="text-xs">
                {t("Operational records written by the dispatch confirmation.", "السجلات التشغيلية التي تم حفظها عند تأكيد الصرف.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2.5 md:grid-cols-2">
              <RecordRow icon={Truck} label={t("KitchenDelivery record", "سجل تسليم المطبخ")} value={result.systemRecords.kitchenDeliveryRecord} />
              <RecordRow icon={BookOpen} label={t("DeliveryLedger update", "تحديث دفتر التسليم")} value={result.systemRecords.deliveryLedgerUpdate} />
              <RecordRow icon={ClipboardCheck} label={t("Request status update", "تحديث حالة الطلب")} value={statusLabel(result.deliveryLedger.currentRequestStatus)} />
              <RecordRow icon={Bell} label={t("Real-time notification sent to Kitchen Manager", "إشعار فوري مرسل إلى مدير المطبخ")} value={t(result.systemRecords.realtimeNotification, "تم الإرسال إلى مدير المطبخ")} />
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
                <a href="/dashboard/inventory/kitchen-dispatch-queue">
                  <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  {t("Back to Kitchen Dispatch Queue", "العودة إلى قائمة صرف المطبخ")}
                </a>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                <a href={`#${result.systemRecords.deliveryLedgerUpdate}`}>
                  <BookOpen className="size-3.5" />
                  {t("View Delivery Ledger", "عرض دفتر التسليم")}
                </a>
              </Button>
              <Button className="w-full justify-start gap-1.5" asChild>
                <a href="/dashboard/inventory/kitchen-dispatch-queue/record-dispatch">
                  <Plus className="size-3.5" />
                  {t("Record Another Dispatch", "تسجيل صرف آخر")}
                </a>
              </Button>
              <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
                <a href={`#${result.requestId}`}>
                  <FileText className="size-3.5" />
                  {t("Open Request Details", "فتح تفاصيل الطلب")}
                </a>
              </Button>

              <Separator className="my-3" />

              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("Warnings", "التحذيرات")}
                </p>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-foreground">{t("Partial dispatch warning", "تحذير صرف جزئي")}</span>
                    <Badge variant="outline" className={cn("h-5 text-[10px]", result.warnings.partialDispatch ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400" : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400")}>
                      {result.warnings.partialDispatch ? t("Triggered", "تم التفعيل") : t("Clear", "سليم")}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-foreground">{t("48-hour escalation warning", "تحذير تصعيد 48 ساعة")}</span>
                    <Badge variant="outline" className={cn("h-5 text-[10px]", result.warnings.escalation48h ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400" : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400")}>
                      {result.warnings.escalation48h ? t("Triggered", "تم التفعيل") : t("Clear", "سليم")}
                    </Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
