"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  PackageCheck,
  ReceiptText,
  Search,
  Send,
  Truck,
} from "lucide-react";
import {
  Badge,
  Button,
  Input,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
  SummaryGrid,
  SummaryItem,
} from "@/components";
import { shortId, useFactoryTranslation, useLocationNames } from "../../../lib";
import { useBranchDispatchDraft } from "../application/use-branch-dispatch-draft";
import { formatGrams } from "../domain/formatting";

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value));
}

export function RecordBranchDispatchPage({ initialRequestId = "" }: { initialRequestId?: string }) {
  const { t } = useFactoryTranslation();
  const { resolve: resolveLocation } = useLocationNames();
  const router = useRouter();
  const controller = useBranchDispatchDraft(initialRequestId);
  const [draftRequestId, setDraftRequestId] = React.useState(controller.requestId || initialRequestId);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setDraftRequestId(controller.requestId || initialRequestId);
    });
    return () => {
      active = false;
    };
  }, [controller.requestId, initialRequestId]);

  async function handleLoad() {
    const nextPickList = await controller.load(draftRequestId);
    if (nextPickList) {
      setDraftRequestId(nextPickList.requestId);
    }
  }

  async function handleDispatch() {
    const result = await controller.dispatch();
    if (result) {
      router.push(`/dashboard/inventory/branch-direct-distribution-queue/dispatch-result?requestId=${encodeURIComponent(controller.requestId)}`);
    }
  }

  const totalApproved = controller.pickList?.lines.reduce((sum, line) => sum + line.approvedQtyG, 0) ?? 0;
  const totalRequested = controller.pickList?.lines.reduce((sum, line) => sum + line.requestedQtyG, 0) ?? 0;
  const totalPicked = controller.pickList?.lines.reduce(
    (sum, line) => sum + line.batches.reduce((batchSum, batch) => batchSum + batch.pickedQtyG, 0),
    0,
  ) ?? 0;

  return (
    <PageContainer>
      <PageHeader
        icon={Truck}
        iconTone="info"
        title={t("branchDistribution.recordBranchDispatch_2")}
        description={t("Load the branch FEFO pick-list, then confirm dispatch through the branch request workflow.", "حمّل قائمة FEFO للفرع ثم أكد الصرف من خلال مسار طلب الفرع.")}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/inventory/branch-direct-distribution-queue">
              <ArrowLeft className="size-3.5" />
              {t("branchDistribution.backToBranchQueue")}
            </Link>
          </Button>
        }
      />

      {controller.error ? (
        <StatusBanner
          tone="danger"
          title={t("Branch request could not be loaded", "تعذر تحميل طلب الفرع")}
          description={controller.error}
        />
      ) : null}

      <SectionCard
        icon={Search}
        title={t("Load branch request", "تحميل طلب الفرع")}
        description={t("Enter the branch request ID to fetch the FEFO pick-list.", "أدخل رقم طلب الفرع لجلب قائمة FEFO.")}
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              {t("branchDistribution.branchRequestId")}
            </label>
            <Input
              value={draftRequestId}
              onChange={(event) => setDraftRequestId(event.target.value)}
              placeholder="bbbbbbbb-0000-0000-0000-000000000901"
              className="font-mono"
              dir="ltr"
            />
          </div>
          <Button className="gap-1.5" onClick={handleLoad} disabled={controller.loading}>
            {controller.loading ? <Loader2 className="size-3.5 animate-spin" /> : <Search className="size-3.5" />}
            {t("Load pick-list", "تحميل قائمة الاختيار")}
          </Button>
        </div>
      </SectionCard>

      {controller.pickList ? (
        <>
          <SectionCard
            icon={PackageCheck}
            title={t("FEFO pick-list preview", "معاينة قائمة FEFO")}
            description={t("Preview the batches the backend will consume before dispatch.", "عاين الدفعات التي سيستهلكها النظام قبل الصرف.")}
          >
            <SummaryGrid columns={4}>
              <SummaryItem label={t("branchDistribution.branchRequestId")} value={shortId(controller.pickList.requestId, "BR")} />
              <SummaryItem label={t("Request lines", "أسطر الطلب")} value={controller.pickList.lines.length} />
              <SummaryItem label={t("branchDistribution.approvedQuantityInGrams")} value={formatGrams(totalApproved)} />
              <SummaryItem label={t("Requested quantity", "الكمية المطلوبة")} value={formatGrams(totalRequested)} />
              <SummaryItem label={t("Picked quantity", "الكمية المختارة")} value={formatGrams(totalPicked)} />
              <SummaryItem label={t("branchDistribution.transfervoucherReference")} value={controller.result?.dispatchVoucherId ?? t("Not generated yet", "لم يتم إنشاؤه بعد")} />
            </SummaryGrid>
          </SectionCard>

          <SectionCard
            icon={ReceiptText}
            title={t("FEFO batch breakdown", "تفاصيل دفعات FEFO")}
            description={t("Available quantity and picked quantity per batch.", "الكمية المتاحة والكمية المختارة لكل دفعة.")}
            contentPadding="bare"
          >
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-44 ps-4">{t("Line ID", "رقم السطر")}</TableHead>
                    <TableHead className="min-w-44">{t("branchDistribution.sku")}</TableHead>
                    <TableHead className="min-w-36">{t("branchDistribution.sourceLocation")}</TableHead>
                    <TableHead className="min-w-32">{t("Requested quantity", "الكمية المطلوبة")}</TableHead>
                    <TableHead className="min-w-32">{t("branchDistribution.approvedQuantityInGrams")}</TableHead>
                    <TableHead className="min-w-36">{t("Picked quantity", "الكمية المختارة")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {controller.pickList.lines.map((line) => {
                    const pickedQty = line.batches.reduce((sum, batch) => sum + batch.pickedQtyG, 0);
                    return (
                      <React.Fragment key={line.lineId}>
                        <TableRow>
                          <TableCell className="ps-4 font-mono text-xs">{shortId(line.lineId)}</TableCell>
                          <TableCell className="font-mono text-xs">{shortId(line.skuId, "SKU")}</TableCell>
                          <TableCell className="font-mono text-xs">{resolveLocation(line.sourceLocationId)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.requestedQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.approvedQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(pickedQty)}</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell colSpan={6} className="px-0 py-0">
                            <div className="border-t border-border/60 bg-muted/20 px-4 py-3">
                              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                {t("Batch consumption", "استهلاك الدفعات")}
                              </p>
                              <div className="overflow-x-auto">
                                <Table>
                                  <TableHeader>
                                    <TableRow className="hover:bg-transparent">
                                      <TableHead className="min-w-44">{t("Batch ID", "رقم الدفعة")}</TableHead>
                                      <TableHead className="min-w-28">{t("branchDistribution.expiryDate")}</TableHead>
                                      <TableHead className="min-w-32">{t("Available quantity", "الكمية المتاحة")}</TableHead>
                                      <TableHead className="min-w-32">{t("Picked quantity", "الكمية المختارة")}</TableHead>
                                      <TableHead className="min-w-28">{t("Unit cost", "تكلفة الوحدة")}</TableHead>
                                      <TableHead className="min-w-40">{t("Received at", "وقت الاستلام")}</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {line.batches.map((batch) => (
                                      <TableRow key={batch.batchId}>
                                        <TableCell className="font-mono text-xs">{shortId(batch.batchId, "BAT")}</TableCell>
                                        <TableCell className="font-mono text-xs">{formatDate(batch.expiryDate)}</TableCell>
                                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(batch.availableQtyG)}</TableCell>
                                        <TableCell className="font-mono text-xs tabular-nums">{formatGrams(batch.pickedQtyG)}</TableCell>
                                        <TableCell className="font-mono text-xs tabular-nums">{batch.unitCostPerG.toFixed(4)}</TableCell>
                                        <TableCell className="font-mono text-xs">{formatDateTime(batch.receivedAt)}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </DataTableScroll>
          </SectionCard>

          <SectionCard
            icon={Send}
            title={t("branchDistribution.confirmDispatch")}
            description={t("Dispatch will create the transfer voucher, deduct FEFO stock, and update the branch request status.", "سيؤدي الصرف إلى إنشاء سند التحويل وخصم مخزون FEFO وتحديث حالة طلب الفرع.")}
            contentClassName="space-y-3"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className="gap-1.5" onClick={handleDispatch} disabled={controller.dispatching}>
                {controller.dispatching ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                {t("branchDistribution.confirmDispatch")}
              </Button>
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/branch-direct-distribution-queue/dispatch-result">
                  <ReceiptText className="size-3.5" />
                  {t("Open latest dispatch result", "فتح آخر نتيجة صرف")}
                </Link>
              </Button>
            </div>
            <Separator />
            <p className="text-xs text-muted-foreground">
              {t("This flow uses POST /api/factory/branch-requests/{id}/dispatch.", "يستخدم هذا المسار POST /api/factory/branch-requests/{id}/dispatch.")}
            </p>
          </SectionCard>
        </>
      ) : null}

      {!controller.pickList && !controller.loading ? (
        <SectionCard
          icon={PackageCheck}
          title={t("No pick-list loaded", "لا توجد قائمة اختيار محملة")}
          description={t("Load a real approved branch request to preview FEFO batches.", "حمّل طلب فرع معتمد حقيقي لمعاينة دفعات FEFO.")}
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline" className="h-5 text-[10px]">
              {t("Awaiting request", "بانتظار الطلب")}
            </Badge>
            {t("Use an APPROVED_FULL or APPROVED_PARTIAL branch request.", "استخدم طلب فرع بحالة APPROVED_FULL أو APPROVED_PARTIAL.")}
          </div>
        </SectionCard>
      ) : null}
    </PageContainer>
  );
}
