"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  PackageCheck,
  ReceiptText,
  Send,
  Truck,
} from "lucide-react";
import { Button, Separator, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { ProtectedRoute } from "@maharaja/auth";
import {
  DataTableScroll,
  Metric,
  MetricGrid,
  OutcomeRow,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { formatGrams } from "../domain/formatting";
import { useDispatchResult } from "../application/use-dispatch-result";

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function DispatchResultPage({ requestId }: { requestId?: string }) {
  const { t } = useFactoryTranslation();
  const snapshot = useDispatchResult(requestId);
  const result = snapshot?.result;

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "inventory_manager"] }}>
    <PageContainer>
      <PageHeader
        icon={CheckCircle2}
        iconTone="success"
        title={t("kitchenDispatch.kitchenDispatchResult")}
        description={t("kitchenDispatch.dispatchConfirmedAgainstTheBackendRequest")}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/inventory/kitchen-dispatch-queue">
                <ArrowLeft className="size-3.5" />
                {t("kitchenDispatch.backToKitchenDispatchQueue")}
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/dashboard/inventory/kitchen-dispatch-queue/record-dispatch">
                <Truck className="size-3.5" />
                {t("kitchenDispatch.recordAnotherDispatch")}
              </Link>
            </Button>
          </>
        }
      />

      {!result ? (
        <StatusBanner
          tone="warning"
          icon={Clock}
          title={t("kitchenDispatch.noDispatchResultFound")}
          description={t("kitchenDispatch.openTheDispatchFormAndConfirmARequest")}
        />
      ) : null}

      {result ? (
        <>
          <SectionCard icon={Send} title={t("kitchenDispatch.dispatchRecord")} description={t("kitchenDispatch.backendResponseForTheRequestDispatch")}>
            <MetricGrid columns={3}>
              <Metric icon={ReceiptText} label={t("kitchenDispatch.requestId")} value={result.id} />
              <Metric icon={CheckCircle2} label={t("kitchenDispatch.status")} value={result.status} tone="success" />
              <Metric icon={ReceiptText} label={t("kitchenDispatch.dispatchVoucherId")} value={result.dispatchVoucherId ?? "—"} />
              <Metric icon={Clock} label={t("kitchenDispatch.submittedAt")} value={formatDateTime(result.submittedAt)} />
              <Metric icon={Clock} label={t("kitchenDispatch.approvedAt")} value={formatDateTime(result.approvedAt)} />
              <Metric icon={Clock} label={t("kitchenDispatch.dispatchedAt")} value={formatDateTime(result.dispatchedAt)} />
            </MetricGrid>
          </SectionCard>

          <SectionCard
            icon={PackageCheck}
            title={t("kitchenDispatch.requestLines")}
            description={t("kitchenDispatch.requestLineQuantitiesAndNeedByDates")}
            contentPadding="bare"
          >
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-44 ps-4">{t("kitchenDispatch.lineId")}</TableHead>
                    <TableHead className="min-w-44">{t("kitchenDispatch.itemId")}</TableHead>
                    <TableHead className="min-w-32">{t("kitchenDispatch.requestedQty")}</TableHead>
                    <TableHead className="min-w-32">{t("kitchenDispatch.approvedQty")}</TableHead>
                    <TableHead className="min-w-36 pe-4">{t("kitchenDispatch.needByDate")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.lines.map((line) => (
                    <TableRow key={line.id}>
                      <TableCell className="ps-4 font-mono text-xs">{line.id}</TableCell>
                      <TableCell className="font-mono text-xs">{line.itemId}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.requestedQtyG)}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">{formatGrams(line.approvedQtyG ?? 0)}</TableCell>
                      <TableCell className="pe-4 font-mono text-xs">{formatDateTime(line.needByDate)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableScroll>
          </SectionCard>

          {snapshot?.pickList ? (
            <SectionCard
              icon={ReceiptText}
              title={t("kitchenDispatch.fefoPickListUsed")}
              description={t("kitchenDispatch.batchesSelectedByExpiryThenReceivedDate")}
              contentPadding="bare"
            >
              <DataTableScroll>
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-44 ps-4">{t("kitchenDispatch.lineId")}</TableHead>
                      <TableHead className="min-w-44">{t("kitchenDispatch.batchId")}</TableHead>
                      <TableHead className="min-w-28">{t("kitchenDispatch.expiryDate")}</TableHead>
                      <TableHead className="min-w-32">{t("kitchenDispatch.availableQty")}</TableHead>
                      <TableHead className="min-w-32">{t("kitchenDispatch.pickedQty")}</TableHead>
                      <TableHead className="min-w-28">{t("kitchenDispatch.unitCost")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {snapshot.pickList.lines.flatMap((line) =>
                      line.batches.map((batch) => (
                        <TableRow key={`${line.lineId}-${batch.batchId}`}>
                          <TableCell className="ps-4 font-mono text-xs">{line.lineId}</TableCell>
                          <TableCell className="font-mono text-xs">{batch.batchId}</TableCell>
                          <TableCell className="font-mono text-xs">{batch.expiryDate ?? "—"}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(batch.availableQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{formatGrams(batch.pickedQtyG)}</TableCell>
                          <TableCell className="font-mono text-xs tabular-nums">{batch.unitCostPerG.toFixed(4)}</TableCell>
                        </TableRow>
                      )),
                    )}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </SectionCard>
          ) : null}

          <SectionCard icon={PackageCheck} title={t("kitchenDispatch.dispatchOutcome")}>
            <div className="grid gap-2.5 md:grid-cols-2">
              <OutcomeRow icon={Truck} label={t("kitchenDispatch.dispatchVoucherId")} value={result.dispatchVoucherId ?? "—"} />
              <OutcomeRow icon={Clock} label={t("kitchenDispatch.receivedAt")} value={formatDateTime(result.receivedAt)} />
              <OutcomeRow icon={ReceiptText} label={t("kitchenDispatch.rejectionReason")} value={result.rejectionReason ?? "—"} />
              <OutcomeRow icon={CheckCircle2} label={t("kitchenDispatch.status")} value={result.status} />
            </div>

            <Separator className="my-4" />

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/kitchen-dispatch-queue">
                  <ArrowLeft className="size-3.5" />
                  {t("kitchenDispatch.backToKitchenDispatchQueue")}
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/dashboard/inventory/kitchen-dispatch-queue/record-dispatch">
                  <Truck className="size-3.5" />
                  {t("kitchenDispatch.recordAnotherDispatch")}
                </Link>
              </Button>
            </div>
          </SectionCard>
        </>
      ) : null}
    </PageContainer>
    </ProtectedRoute>
  );
}
