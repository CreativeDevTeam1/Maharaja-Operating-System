"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  PackageCheck,
  ReceiptText,
  Truck,
} from "lucide-react";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  DataTableScroll,
  Metric,
  MetricGrid,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
  SummaryGrid,
  SummaryItem,
} from "@/components";
import { shortId, useFactoryTranslation, useLocationNames } from "../../../lib";
import { useBranchDispatchResult } from "../application/use-branch-dispatch-result";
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

export function BranchDispatchResultPage({ requestId }: { requestId?: string }) {
  const { t } = useFactoryTranslation();
  const { resolve: resolveLocation } = useLocationNames();
  const snapshot = useBranchDispatchResult(requestId);
  const result = snapshot?.result;
  const pickList = snapshot?.pickList;

  const totalApproved = pickList?.lines.reduce((sum, line) => sum + line.approvedQtyG, 0) ?? 0;
  const totalPicked = pickList?.lines.reduce(
    (sum, line) => sum + line.batches.reduce((batchSum, batch) => batchSum + batch.pickedQtyG, 0),
    0,
  ) ?? 0;

  return (
    <PageContainer>
      <PageHeader
        icon={CheckCircle2}
        iconTone={result ? "success" : "info"}
        title={t("branchDistribution.branchDispatchResult")}
        description={t("Direct-distribution branch dispatch response and FEFO batch preview.", "استجابة صرف التوزيع المباشر للفرع ومعاينة دفعات FEFO.")}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/inventory/branch-direct-distribution-queue">
              <ArrowLeft className="size-3.5" />
              {t("branchDistribution.backToBranchQueue")}
            </Link>
          </Button>
        }
      />

      {!snapshot ? (
        <StatusBanner
          tone="warning"
          icon={Clock}
          title={t("No dispatch result loaded", "لا توجد نتيجة صرف محملة")}
          description={t("Open a branch request, load its FEFO pick-list, and confirm dispatch first.", "افتح طلب فرع وحمّل قائمة FEFO ثم أكد الصرف أولا.")}
        />
      ) : null}

      {result ? (
        <SectionCard icon={Truck} title={t("branchDistribution.dispatchResult")}>
          <MetricGrid columns={4}>
            <Metric icon={CheckCircle2} label={t("branchDistribution.status")} value={result.status} tone={result.status === "DISPATCHED" ? "success" : "info"} />
            <Metric icon={PackageCheck} label={t("branchDistribution.branchRequestId")} value={shortId(result.id, "BR")} />
            <Metric icon={PackageCheck} label={t("branchDistribution.branch")} value={result.externalRequestNumber ?? resolveLocation(result.branchLocationId)} />
            <Metric icon={Truck} label={t("branchDistribution.transfervoucherReference")} value={result.dispatchVoucherId ?? "—"} />
            <Metric icon={Clock} label={t("branchDistribution.dispatchedAt")} value={formatDateTime(result.dispatchedAt)} />
            <Metric icon={Clock} label={t("Approved at", "وقت الاعتماد")} value={formatDateTime(result.approvedAt)} />
            <Metric icon={Clock} label={t("Submitted at", "وقت الإرسال")} value={formatDateTime(result.submittedAt)} />
            <Metric icon={PackageCheck} label={t("Request lines", "أسطر الطلب")} value={result.lines.length} />
          </MetricGrid>
        </SectionCard>
      ) : null}

      {pickList ? (
        <SectionCard
          icon={ReceiptText}
          title={t("FEFO batch breakdown", "تفاصيل دفعات FEFO")}
          description={t("The batch consumption preview captured before dispatch.", "معاينة استهلاك الدفعات التي تم حفظها قبل الصرف.")}
        >
          <SummaryGrid columns={4}>
            <SummaryItem label={t("branchDistribution.branchRequestId")} value={shortId(pickList.requestId, "BR")} />
            <SummaryItem label={t("Request lines", "أسطر الطلب")} value={pickList.lines.length} />
            <SummaryItem label={t("branchDistribution.approvedQuantityInGrams")} value={formatGrams(totalApproved)} />
            <SummaryItem label={t("Picked quantity", "الكمية المختارة")} value={formatGrams(totalPicked)} />
          </SummaryGrid>

          <div className="mt-4 overflow-hidden rounded-md border border-border/60">
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-44 ps-4">{t("Line ID", "رقم السطر")}</TableHead>
                    <TableHead className="min-w-44">{t("branchDistribution.sku")}</TableHead>
                    <TableHead className="min-w-36">{t("branchDistribution.sourceLocation")}</TableHead>
                    <TableHead className="min-w-32">{t("branchDistribution.approvedQuantityInGrams")}</TableHead>
                    <TableHead className="min-w-36">{t("Picked quantity", "الكمية المختارة")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pickList.lines.map((line) => {
                    const pickedQty = line.batches.reduce((sum, batch) => sum + batch.pickedQtyG, 0);
                    return (
                      <React.Fragment key={line.lineId}>
                        <TableRow>
                          <TableCell className="ps-4 font-mono text-xs">{shortId(line.lineId)}</TableCell>
                          <TableCell className="font-mono text-xs">{shortId(line.skuId, "SKU")}</TableCell>
                          <TableCell className="font-mono text-xs">{resolveLocation(line.sourceLocationId)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.approvedQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(pickedQty)}</TableCell>
                        </TableRow>
                        {line.batches.map((batch) => (
                          <TableRow key={shortId(batch.batchId, "BAT")} className="bg-muted/20">
                            <TableCell className="ps-8 font-mono text-xs text-muted-foreground" colSpan={2}>
                              {shortId(batch.batchId, "BAT")}
                            </TableCell>
                            <TableCell className="font-mono text-xs">{formatDate(batch.expiryDate)}</TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">{formatGrams(batch.availableQtyG)}</TableCell>
                            <TableCell className="font-mono text-xs tabular-nums">
                              {formatGrams(batch.pickedQtyG)} / {batch.unitCostPerG.toFixed(4)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </DataTableScroll>
          </div>
        </SectionCard>
      ) : null}

      <SectionCard icon={PackageCheck} title={t("branchDistribution.primaryActions")} contentClassName="space-y-2">
        <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
          <Link href="/dashboard/inventory/branch-direct-distribution-queue">
            <ArrowLeft className="size-3.5" />
            {t("branchDistribution.backToBranchQueue")}
          </Link>
        </Button>
        {snapshot?.requestId ? (
          <Button variant="outline" className="w-full justify-start gap-1.5" asChild>
            <Link href={`/dashboard/inventory/branch-direct-distribution-queue/record-dispatch?requestId=${encodeURIComponent(snapshot.requestId)}`}>
              <ReceiptText className="size-3.5" />
              {t("Reopen FEFO preview", "إعادة فتح معاينة FEFO")}
            </Link>
          </Button>
        ) : null}
      </SectionCard>
    </PageContainer>
  );
}
