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
import { Badge, Button, Separator } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  Metric,
  MetricGrid,
  OutcomeRow,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useDispatchResult } from "../application/use-dispatch-result";
import { formatGrams } from "../domain/formatting";

export function DispatchResultPage() {
  const { t } = useFactoryTranslation();
  const result = useDispatchResult();

  function statusLabel(status: typeof result.deliveryLedger.currentRequestStatus) {
    if (status === "PARTIALLY_FULFILLED") return t("PARTIALLY_FULFILLED", "منفذ جزئيا");
    if (status === "FULFILLED") return t("FULFILLED", "مكتمل");
    return t("APPROVED", "معتمد");
  }

  return (
    <PageContainer>
      <PageHeader
        icon={CheckCircle2}
        iconTone="success"
        title={t("Kitchen Dispatch Result", "نتيجة صرف المطبخ")}
        description={t(
          "Physical dispatch recorded, delivery ledger updated, and Kitchen Manager notified.",
          "تم تسجيل الصرف الفعلي وتحديث دفتر التسليم وإشعار مدير المطبخ.",
        )}
        actions={
          <>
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
          </>
        }
      />

      {result.warnings.partialDispatch ? (
        <StatusBanner
          tone="warning"
          icon={AlertTriangle}
          title={t("Partial dispatch warning", "تحذير صرف جزئي")}
          description={t(
            "The dispatched quantity is less than the remaining balance. The request remains partially fulfilled.",
            "كمية الصرف أقل من الرصيد المتبقي. سيبقى الطلب منفذا جزئيا.",
          )}
        />
      ) : null}

      {result.warnings.escalation48h ? (
        <StatusBanner
          tone="danger"
          icon={Clock}
          title={t("48-hour escalation warning", "تحذير تصعيد 48 ساعة")}
          description={t("A partial request remains open long enough to require escalation review.", "طلب جزئي ما زال مفتوحا لمدة تتطلب مراجعة تصعيد.")}
        />
      ) : null}

      <SectionCard
        icon={Truck}
        title={t("Result Summary", "ملخص النتيجة")}
        description={t("Confirmation of the physical dispatch event.", "تأكيد حدث الصرف الفعلي.")}
      >
        <MetricGrid columns={4}>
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
        </MetricGrid>
      </SectionCard>

      <SectionCard
        icon={BookOpen}
        title={t("Delivery Ledger", "دفتر التسليم")}
        description={t("How the request delivery ledger changed after dispatch.", "كيف تغير دفتر تسليم الطلب بعد الصرف.")}
      >
        <MetricGrid columns={3}>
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
        </MetricGrid>
      </SectionCard>

      <SectionCard
        icon={Send}
        title={t("System Records Created / Updated", "سجلات النظام المنشأة / المحدثة")}
        description={t("Operational records written by the dispatch confirmation.", "السجلات التشغيلية التي تم حفظها عند تأكيد الصرف.")}
      >
        <div className="grid gap-2.5 md:grid-cols-2">
          <OutcomeRow icon={Truck} label={t("KitchenDelivery record", "سجل تسليم المطبخ")} value={result.systemRecords.kitchenDeliveryRecord} />
          <OutcomeRow icon={BookOpen} label={t("DeliveryLedger update", "تحديث دفتر التسليم")} value={result.systemRecords.deliveryLedgerUpdate} />
          <OutcomeRow icon={ClipboardCheck} label={t("Request status update", "تحديث حالة الطلب")} value={statusLabel(result.deliveryLedger.currentRequestStatus)} />
          <OutcomeRow icon={Bell} label={t("Real-time notification sent to Kitchen Manager", "إشعار فوري مرسل إلى مدير المطبخ")} value={t(result.systemRecords.realtimeNotification, "تم الإرسال إلى مدير المطبخ")} />
        </div>
      </SectionCard>

      <SectionCard icon={PackageCheck} title={t("Warnings & Follow-up", "التحذيرات والمتابعة")} contentClassName="space-y-3">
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
      </SectionCard>
    </PageContainer>
  );
}
