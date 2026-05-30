"use client";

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
} from "lucide-react";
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
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useDispatchResult } from "../application/use-dispatch-result";
import { formatGrams } from "../domain/formatting";
import { Metric } from "../../../components/data-display";

export function DispatchResultPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = (en: string, ar: string) => (isRtl ? ar : en);
  const result = useDispatchResult();

  function statusLabel(status: typeof result.deliveryLedger.currentRequestStatus) {
    if (status === "PARTIALLY_FULFILLED") return t("PARTIALLY_FULFILLED", "منفذ جزئيا");
    if (status === "FULFILLED") return t("FULFILLED", "مكتمل");
    return t("APPROVED", "معتمد");
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-green-500/10 ring-1 ring-green-500/20">
            <CheckCircle2 className="size-5 text-green-700 dark:text-green-400" />
          </div>
          <div>
            <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Kitchen Dispatch Result", "نتيجة صرف المطبخ")}</h1>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Physical dispatch recorded, delivery ledger updated, and Kitchen Manager notified.",
                "تم تسجيل الصرف الفعلي وتحديث دفتر التسليم وإشعار مدير المطبخ.",
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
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

      {result.warnings.partialDispatch ? (
        <Alert className="border-yellow-500/30 bg-yellow-500/[0.06] text-yellow-800 dark:text-yellow-300">
          <AlertTriangle className="size-4" />
          <AlertTitle>{t("Partial dispatch warning", "تحذير صرف جزئي")}</AlertTitle>
          <AlertDescription>
            {t(
              "The dispatched quantity is less than the remaining balance. The request remains partially fulfilled.",
              "كمية الصرف أقل من الرصيد المتبقي. سيبقى الطلب منفذا جزئيا.",
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      {result.warnings.escalation48h ? (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <Clock className="size-4" />
          <AlertTitle>{t("48-hour escalation warning", "تحذير تصعيد 48 ساعة")}</AlertTitle>
          <AlertDescription>{t("A partial request remains open long enough to require escalation review.", "طلب جزئي ما زال مفتوحا لمدة تتطلب مراجعة تصعيد.")}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Truck className="size-4 text-muted-foreground" />
            {t("Result Summary", "ملخص النتيجة")}
          </CardTitle>
          <CardDescription className="text-xs">{t("Confirmation of the physical dispatch event.", "تأكيد حدث الصرف الفعلي.")}</CardDescription>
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
            <Metric
              icon={BookOpen}
              label={t("Remaining balance", "الرصيد المتبقي")}
              value={formatGrams(result.remainingBalance)}
              tone={result.remainingBalance > 0 ? "warning" : "success"}
            />
          </div>
        </CardContent>
      </Card>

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
                <Metric
                  icon={BookOpen}
                  label={t("Remaining balance", "الرصيد المتبقي")}
                  value={formatGrams(result.deliveryLedger.remainingBalance)}
                  tone={result.deliveryLedger.remainingBalance > 0 ? "warning" : "success"}
                />
                <Metric icon={Clock} label={t("Last updated time", "آخر وقت تحديث")} value={result.deliveryLedger.lastUpdatedTime} />
                <Metric
                  icon={ClipboardCheck}
                  label={t("Current request status", "حالة الطلب الحالية")}
                  value={statusLabel(result.deliveryLedger.currentRequestStatus)}
                  tone={result.deliveryLedger.currentRequestStatus === "PARTIALLY_FULFILLED" ? "warning" : "success"}
                />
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

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <PackageCheck className="size-4 text-muted-foreground" />
                {t("Warnings & Follow-up", "التحذيرات والمتابعة")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2 sm:flex-1">
                  <span className="text-xs text-foreground">{t("Partial dispatch warning", "تحذير صرف جزئي")}</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "h-5 text-[10px]",
                      result.warnings.partialDispatch
                        ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400"
                        : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                    )}
                  >
                    {result.warnings.partialDispatch ? t("Triggered", "تم التفعيل") : t("Clear", "سليم")}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-3 py-2 sm:flex-1">
                  <span className="text-xs text-foreground">{t("48-hour escalation warning", "تحذير تصعيد 48 ساعة")}</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "h-5 text-[10px]",
                      result.warnings.escalation48h
                        ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                        : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                    )}
                  >
                    {result.warnings.escalation48h ? t("Triggered", "تم التفعيل") : t("Clear", "سليم")}
                  </Badge>
                </div>
              </div>
              <Separator />
              <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
                <Button variant="outline" className="gap-1.5" asChild>
                  <a href={`#${result.systemRecords.deliveryLedgerUpdate}`}>
                    <BookOpen className="size-3.5" />
                    {t("View Delivery Ledger", "عرض دفتر التسليم")}
                  </a>
                </Button>
                <Button variant="outline" className="gap-1.5" asChild>
                  <a href={`#${result.requestId}`}>
                    <FileText className="size-3.5" />
                    {t("Open Request Details", "فتح تفاصيل الطلب")}
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
      </div>
    </div>
  );
}

function RecordRow({ icon: Icon, label, value }: { icon: typeof BookOpen; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-border bg-background px-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 break-words font-mono text-xs text-muted-foreground">{value}</p>
      </div>
    </div>
  );
}
