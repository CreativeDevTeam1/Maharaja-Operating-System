"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  PackageSearch,
  Plus,
  Save,
  Send,
  Trash2,
  UserMinus,
} from "lucide-react";
import {
  Badge,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  DatePicker,
  PageContainer,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  SummaryGrid,
  SummaryItem,
  ValidationItem,
  ValidationPanel,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useConsumptionRecord } from "../application/use-consumption-record";
import { formatGrams, formatMoney } from "../domain/formatting";
import type { LineErrorKey } from "../domain/types";

export function EmployeeConsumptionPage() {
  const { t, dir } = useFactoryTranslation();
  const controller = useConsumptionRecord();

  const lineErrorLabel = React.useCallback(
    (key: LineErrorKey): string => {
      const labels: Record<LineErrorKey, string> = {
        "SKU must allow EMPLOYEE_CONSUMPTION": t("SKU not allowed", "الصنف غير مسموح"),
        "Quantity must be greater than zero": t("Quantity must be > 0", "الكمية يجب أن تكون أكبر من صفر"),
        "Quantity must be in grams": t("Quantity must be grams", "الكمية يجب أن تكون بالجرام"),
        "Enough unexpired stock must be available": t("Insufficient unexpired stock", "مخزون غير منتهي غير كاف"),
        "No negative stock": t("Negative stock blocked", "تم منع الرصيد السالب"),
      };
      return labels[key];
    },
    [t],
  );

  async function handleSubmit() {
    const result = await controller.submit();
    if (result) {
      window.location.href = "/dashboard/inventory/employee-consumption-record/approval-status";
    }
  }

  if (controller.loading) {
    return <PageLoading variant="form" />;
  }

  return (
    <PageContainer>
      <PageHeader
        icon={UserMinus}
        iconTone="info"
        title={t("Employee Consumption Record", "سجل استهلاك الموظفين")}
        description={t(
          "Inventory Manager records authorized daily employee consumption from inventory.",
          "يسجل مدير المخزون الاستهلاك اليومي المعتمد للموظفين من المخزون.",
        )}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Cancel", "إلغاء")}
            </a>
          </Button>
        }
      />

      {controller.submitted ? (
        <StatusBanner
          tone="success"
          icon={CheckCircle2}
          title={t("Submitted for GM Approval", "تم الإرسال لاعتماد المدير العام")}
          description={t("The employee consumption record is awaiting General Manager approval.", "سجل استهلاك الموظفين بانتظار اعتماد المدير العام.")}
        />
      ) : null}

      {controller.draftSaved ? (
        <StatusBanner
          tone="info"
          icon={Save}
          title={t("Draft saved", "تم حفظ المسودة")}
          description={t("You can return and submit it for approval later.", "يمكنك العودة وإرسالها للاعتماد لاحقا.")}
        />
      ) : null}

      <SectionCard icon={ClipboardList} title={t("Top Summary", "الملخص العلوي")}>
        <SummaryGrid columns={5}>
          <div className="rounded-md border border-border/60 p-2.5 sm:p-3">
            <p className="text-[11px] text-muted-foreground sm:text-xs">{t("Date", "التاريخ")}</p>
            <div className="mt-1.5 sm:mt-2">
              <DatePicker value={controller.date} onChange={controller.setDate} placeholder={t("Select date", "اختر التاريخ")} dir={dir} />
            </div>
          </div>
          <SummaryItem label={t("Status", "الحالة")} value={t("Draft", "مسودة")} />
          <SummaryItem label={t("Submitted by", "تم الإرسال بواسطة")} value={t("Inventory Manager", "مدير المخزون")} />
          <SummaryItem label={t("Approval required", "الاعتماد مطلوب من")} value={t("General Manager", "المدير العام")} />
          <SummaryItem label={t("Classification", "التصنيف")} value="EMPLOYEE_CONSUMPTION" />
        </SummaryGrid>
      </SectionCard>

      <SectionCard
        icon={UserMinus}
        title={t("Consumption Form", "نموذج الاستهلاك")}
        description={t("Add employee/group, SKU, quantity in grams, and notes.", "أضف الموظف/المجموعة والصنف والكمية بالجرام والملاحظات.")}
        headerActions={
          <Button size="sm" className="gap-1.5" onClick={controller.addLine}>
            <Plus className="size-3.5" />
            {t("Add line", "إضافة سطر")}
          </Button>
        }
        contentClassName="space-y-4"
      >
        {controller.lines.map((line, index) => (
          <div key={line.id} className="rounded-md border border-border bg-muted/20 p-3">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_160px_1fr_auto]">
              <div className="space-y-1.5">
                <Label className="text-xs">{t("Employee or employee group", "الموظف أو مجموعة الموظفين")}</Label>
                <Select value={line.employeeGroup} onValueChange={(value) => controller.updateLine(line.id, { employeeGroup: value })}>
                  <SelectTrigger className="w-full bg-background" aria-label={t("Employee", "الموظف")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {controller.lookups.employees.map((employee) => (
                      <SelectItem key={employee} value={employee}>
                        {employee}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t("SKU", "الصنف")}</Label>
                <Select value={line.skuId} onValueChange={(value) => controller.updateLine(line.id, { skuId: value })}>
                  <SelectTrigger className="w-full bg-background" aria-label={t("SKU", "الصنف")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {controller.lookups.skus.map((sku) => (
                      <SelectItem key={sku.id} value={sku.id}>
                        {sku.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t("Quantity in grams", "الكمية بالجرام")}</Label>
                <Input type="number" min="0" step="1" value={line.quantityGrams} onChange={(event) => controller.updateLine(line.id, { quantityGrams: event.target.value })} className="bg-background font-mono" dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t("Notes / reason", "ملاحظات / السبب")}</Label>
                <Textarea value={line.notes} onChange={(event) => controller.updateLine(line.id, { notes: event.target.value })} className="min-h-9 resize-none bg-background" />
              </div>
              <div className="flex items-end">
                <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" disabled={controller.lines.length === 1} onClick={() => controller.removeLine(line.id)} aria-label={t("Remove line", "حذف السطر")}>
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {t("Line", "سطر")} {index + 1}
            </p>
          </div>
        ))}
      </SectionCard>

      <SectionCard icon={PackageSearch} title={t("Line Table", "جدول الأسطر")} contentPadding="bare">
        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-44 ps-4">{t("Employee / group", "الموظف / المجموعة")}</TableHead>
                <TableHead className="min-w-44">{t("SKU", "الصنف")}</TableHead>
                <TableHead className="min-w-36">{t("Quantity in grams", "الكمية بالجرام")}</TableHead>
                <TableHead className="min-w-44">{t("Classification", "التصنيف")}</TableHead>
                <TableHead className="min-w-40">{t("Stock availability", "توفر المخزون")}</TableHead>
                <TableHead className="min-w-36">{t("Estimated WAC cost", "تكلفة WAC التقديرية")}</TableHead>
                <TableHead className="min-w-40">{t("Validation status", "حالة التحقق")}</TableHead>
                <StickyActionsHead minWidth="4rem" className="text-end">
                  {t("Remove", "حذف")}
                </StickyActionsHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {controller.details.map(({ line, sku, quantity, estimatedCost, errors }) => (
                <TableRow key={line.id}>
                  <TableCell className="ps-4">{line.employeeGroup}</TableCell>
                  <TableCell>{sku.name}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{Number.isFinite(quantity) ? formatGrams(quantity) : "-"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="h-5 border-blue-500/30 bg-blue-500/10 text-[10px] text-blue-700 dark:text-blue-400">
                      EMPLOYEE_CONSUMPTION
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatGrams(sku.availableUnexpiredGrams)}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{formatMoney(estimatedCost)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn("h-5 text-[10px]", errors.length ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400" : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400")}>
                      {errors.length ? lineErrorLabel(errors[0]) : t("Valid", "صالح")}
                    </Badge>
                  </TableCell>
                  <StickyActionsCell contentAlign="end">
                    <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" disabled={controller.lines.length === 1} onClick={() => controller.removeLine(line.id)} aria-label={t("Remove line", "حذف السطر")}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </StickyActionsCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataTableScroll>
      </SectionCard>

      <SectionCard icon={ClipboardList} title={t("System Preview", "معاينة النظام")} contentClassName="space-y-4">
        <SummaryGrid columns={4}>
          <SummaryItem label={t("Total quantity", "إجمالي الكمية")} value={formatGrams(controller.totalQuantity)} />
          <SummaryItem label={t("Total estimated cost", "إجمالي التكلفة التقديرية")} value={formatMoney(controller.totalEstimatedCost)} />
          <SummaryItem label={t("FEFO deduction preview", "معاينة خصم FEFO")} value={controller.details.map((item) => item.sku.fefoBatch).join(", ")} />
          <SummaryItem label={t("TransferVoucher preview", "معاينة سند التحويل")} value={`EC-TV-${controller.date.replaceAll("-", "")}-DRAFT`} />
        </SummaryGrid>
        <StatusBanner
          tone="info"
          icon={PackageSearch}
          title={t("Expired batches skipped by FEFO", "تم تخطي الدفعات المنتهية بواسطة FEFO")}
          description={t(`${controller.expiredSkippedCount} expired batch(es) skipped before deduction.`, `تم تخطي ${controller.expiredSkippedCount} دفعة منتهية قبل الخصم.`)}
        />
      </SectionCard>

      <ValidationPanel
        title={t("Validation States", "حالات التحقق")}
        banner={
          controller.hasErrors ? (
            <StatusBanner
              tone="danger"
              icon={AlertCircle}
              title={t("Record has validation errors", "السجل يحتوي على أخطاء تحقق")}
              description={t("Fix invalid lines before submitting for approval.", "عالج الأسطر غير الصالحة قبل الإرسال للاعتماد.")}
            />
          ) : null
        }
        actions={
          <>
            <Button className="w-full gap-1.5" disabled={controller.hasErrors || controller.submitting} onClick={handleSubmit}>
              <Send className="size-3.5" />
              {t("Submit for GM Approval", "إرسال لاعتماد المدير العام")}
            </Button>
            <Button variant="outline" className="w-full gap-1.5" onClick={controller.saveDraft}>
              <Save className="size-3.5" />
              {t("Save Draft", "حفظ المسودة")}
            </Button>
            <Button variant="outline" className="w-full gap-1.5" asChild>
              <a href="/dashboard/inventory">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("Cancel", "إلغاء")}
              </a>
            </Button>
          </>
        }
      >
        <ValidationItem label={t("SKU must allow EMPLOYEE_CONSUMPTION", "يجب أن يسمح الصنف باستهلاك الموظفين")} ok={controller.details.every((item) => item.sku.allowsEmployeeConsumption)} detail={t("Only authorized employee consumption SKUs can be submitted.", "يمكن إرسال الأصناف المصرح بها لاستهلاك الموظفين فقط.")} />
        <ValidationItem label={t("Quantity must be in grams", "يجب أن تكون الكمية بالجرام")} ok={controller.details.every((item) => Number.isInteger(item.quantity))} detail={t("All quantities are recorded as integer grams.", "كل الكميات تسجل كجرامات صحيحة.")} />
        <ValidationItem label={t("Quantity must be greater than zero", "يجب أن تكون الكمية أكبر من صفر")} ok={controller.details.every((item) => Number.isFinite(item.quantity) && item.quantity > 0)} detail={t("Zero and negative consumption lines are blocked.", "يتم منع أسطر الاستهلاك الصفرية والسالبة.")} />
        <ValidationItem label={t("Enough unexpired stock must be available", "يجب توفر مخزون غير منتهي كاف")} ok={controller.details.every((item) => item.quantity <= item.sku.availableUnexpiredGrams)} detail={t("FEFO only considers unexpired stock.", "FEFO يعتمد على المخزون غير المنتهي فقط.")} />
        <ValidationItem label={t("Expired batches skipped by FEFO", "تم تخطي الدفعات المنتهية بواسطة FEFO")} ok detail={t("Expired batches are excluded from deductions.", "يتم استبعاد الدفعات المنتهية من الخصم.")} />
        <ValidationItem label={t("No negative stock", "لا يوجد مخزون سالب")} ok={controller.details.every((item) => item.sku.availableUnexpiredGrams - item.quantity >= 0)} detail={t("The preview blocks deductions that would create negative stock.", "المعاينة تمنع أي خصم يؤدي إلى مخزون سالب.")} />
      </ValidationPanel>
    </PageContainer>
  );
}
