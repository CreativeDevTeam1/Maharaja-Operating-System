"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, ExternalLink, Flag, Link2, ShieldAlert } from "lucide-react";
import {
  Badge,
  Button,
  DetailsDialogGrid,
  DetailsDialogItem,
  DetailsDialogSection,
  ViewDetailsDialog,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useFactoryTranslation } from "@/lib";
import { canMarkResolved } from "../domain/resolution";
import type { AlertRow, AlertStatus } from "../domain/types";
import {
  alertMetricLabel,
  alertText,
  categoryLabel,
  detailCategoryLabel,
  moduleLabel,
  priorityBadgeClass,
  priorityLabel,
  statusBadgeClass,
  statusLabel,
} from "./styles";

export type AlertDetailsDialogProps = {
  row: AlertRow;
  /** Row-level action element used as the Dialog trigger. */
  trigger: React.ReactElement;
  /** Reuses the queue's existing status transition. */
  onStatusChange: (id: string, next: AlertStatus) => void;
};

/**
 * Single consolidated record View for an alert.
 *
 * Replaces the previous split between an "Open alert workspace" navigation and
 * a separate "View linked record" popup: everything needed to understand and
 * act on the alert lives in one shared Dialog, so the user never leaves the
 * triage queue.
 *
 * Modality, focus trapping and restoration, sizing, direction, and motion all
 * come from the shared `ViewDetailsDialog`; this component supplies only the
 * alert-specific content and the contextual actions.
 */
export function AlertDetailsDialog({ row, trigger, onStatusChange }: AlertDetailsDialogProps) {
  const { t, isRtl, dir } = useFactoryTranslation();

  const isResolved = row.status === "resolved";
  const canResolve = canMarkResolved(row);
  const canAcknowledge = !isResolved && row.status !== "active";

  return (
    <ViewDetailsDialog
      trigger={trigger}
      title={detailCategoryLabel(row.category, isRtl)}
      description={row.alertId}
      closeLabel={t("Close details", "إغلاق التفاصيل")}
      dir={dir}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Button variant="outline" size="sm" className="gap-1.5 sm:me-auto" asChild>
            <a href={row.linkedHref}>
              <ExternalLink className="size-3.5" aria-hidden="true" />
              {t("alertsMonitoring.openLinkedRecord")}
            </a>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={!canAcknowledge}
            onClick={() => onStatusChange(row.alertId, "active")}
          >
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            {t("alertsMonitoring.acknowledge")}
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            disabled={!canResolve}
            onClick={() => onStatusChange(row.alertId, "resolved")}
          >
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            {t("alertsMonitoring.markResolved")}
          </Button>
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(row.priority))}>
          <Flag className="me-1 size-3" aria-hidden="true" />
          {priorityLabel(row.priority, t)}
        </Badge>
        <Badge variant="outline" className={cn("h-5 text-[10px]", statusBadgeClass(row.status))}>
          {statusLabel(row.status, t)}
        </Badge>
      </div>

      <DetailsDialogGrid>
        <DetailsDialogItem label={t("alertsMonitoring.alertType")} value={categoryLabel(row.category, isRtl)} />
        <DetailsDialogItem label={t("alertsMonitoring.status")} value={statusLabel(row.status, t)} />
        <DetailsDialogItem label={t("alertsMonitoring.priority")} value={priorityLabel(row.priority, t)} />
        <DetailsDialogItem label={t("alertsMonitoring.location")} value={row.location} />
        <DetailsDialogItem label={t("alertsMonitoring.relatedSku")} value={isRtl ? row.skuAr || row.sku : row.sku} />
        <DetailsDialogItem label={t("alertsMonitoring.relatedEntity")} value={alertText(row, "affectedEntity", isRtl)} />
        <DetailsDialogItem label={alertMetricLabel(row.currentValueLabel, isRtl)} value={row.currentValue} valueClassName="font-mono tabular-nums" />
        <DetailsDialogItem label={alertMetricLabel(row.thresholdLabel, isRtl)} value={row.threshold} valueClassName="font-mono tabular-nums" />
        <DetailsDialogItem label={t("alertsMonitoring.createdTime")} value={row.createdAt} />
        <DetailsDialogItem wide label={t("alertsMonitoring.message")} value={alertText(row, "message", isRtl)} />
      </DetailsDialogGrid>

      <DetailsDialogSection icon={AlertCircle} title={t("alertsMonitoring.alertDetail")}>
        <DetailsDialogGrid>
          <DetailsDialogItem wide label={t("alertsMonitoring.triggerReason")} value={alertText(row, "triggerReason", isRtl)} />
          <DetailsDialogItem wide label={t("alertsMonitoring.businessImpact")} value={alertText(row, "businessImpact", isRtl)} />
        </DetailsDialogGrid>
      </DetailsDialogSection>

      <AlertCategoryDetails row={row} />

      <DetailsDialogSection icon={Link2} title={t("alertsMonitoring.linkedRecord")}>
        <DetailsDialogGrid>
          <DetailsDialogItem
            label={t("alertsMonitoring.linkedRecord")}
            value={<bdi>{row.linkedRecord}</bdi>}
            valueClassName="font-mono text-xs"
          />
          <DetailsDialogItem label={t("alertsMonitoring.linkedModule")} value={moduleLabel(row.linkedModule, t)} />
        </DetailsDialogGrid>
      </DetailsDialogSection>
    </ViewDetailsDialog>
  );
}

/** Category-specific metadata, mirroring the fields each alert type carries. */
function AlertCategoryDetails({ row }: { row: AlertRow }) {
  const { t } = useFactoryTranslation();
  const missing = t("Not available", "غير متاح");
  const money = (value: number | undefined) => (value != null ? `EGP ${value.toFixed(2)}` : missing);

  if (row.category === "NEAR_EXPIRY" || row.category === "EXPIRED") {
    return (
      <DetailsDialogSection icon={ShieldAlert} title={t("alertsMonitoring.batchId")}>
        <DetailsDialogGrid>
          <DetailsDialogItem label={t("alertsMonitoring.batchId")} value={row.batchId ?? missing} />
          <DetailsDialogItem label={t("alertsMonitoring.expiryDate")} value={row.expiryDate ?? missing} />
          <DetailsDialogItem label={t("alertsMonitoring.remainingQuantity")} value={row.remainingQuantity ?? missing} />
        </DetailsDialogGrid>
      </DetailsDialogSection>
    );
  }

  if (row.category === "WAC_SPIKE") {
    return (
      <DetailsDialogSection icon={ShieldAlert} title={t("alertsMonitoring.wacPriceSpikeDetails")}>
        <DetailsDialogGrid>
          <DetailsDialogItem label={t("alertsMonitoring.oldWac")} value={money(row.oldWac)} valueClassName="font-mono tabular-nums" />
          <DetailsDialogItem label={t("alertsMonitoring.newWac")} value={money(row.newWac)} valueClassName="font-mono tabular-nums" />
          <DetailsDialogItem label={t("alertsMonitoring.30DayAverage")} value={money(row.thirtyDayAvgWac)} valueClassName="font-mono tabular-nums" />
          <DetailsDialogItem
            label={t("alertsMonitoring.increase")}
            value={row.wacPercentIncrease != null ? `+${row.wacPercentIncrease.toFixed(1)}%` : missing}
            valueClassName="font-mono tabular-nums"
          />
        </DetailsDialogGrid>
      </DetailsDialogSection>
    );
  }

  if (row.category === "DELIVERY_PARTIAL_48H" || row.category === "DELIVERY_EXCEPTION") {
    return (
      <DetailsDialogSection icon={ShieldAlert} title={t("alertsMonitoring.deliveryExceptionDetails")}>
        <DetailsDialogGrid>
          <DetailsDialogItem label={t("alertsMonitoring.requestId")} value={row.requestId ?? missing} />
          <DetailsDialogItem label={t("alertsMonitoring.approvedQuantity")} value={row.approvedQuantity ?? missing} />
          <DetailsDialogItem label={t("alertsMonitoring.dispatchedQuantity")} value={row.dispatchedQuantity ?? missing} />
          <DetailsDialogItem label={t("alertsMonitoring.receivedQuantity")} value={row.receivedQuantity ?? missing} />
          <DetailsDialogItem label={t("alertsMonitoring.remainingBalance")} value={row.remainingBalance ?? missing} />
          <DetailsDialogItem
            label={t("alertsMonitoring.age")}
            value={row.ageHours != null ? `${row.ageHours} h` : missing}
            valueClassName="font-mono tabular-nums"
          />
        </DetailsDialogGrid>
      </DetailsDialogSection>
    );
  }

  if (row.category === "FINANCE_PUSH_FAILURE") {
    return (
      <DetailsDialogSection icon={ShieldAlert} title={t("alertsMonitoring.financePushFailureDetails")}>
        <DetailsDialogGrid>
          <DetailsDialogItem label={t("alertsMonitoring.failedRecordType")} value={row.failedRecordType ?? missing} />
          <DetailsDialogItem
            label={t("alertsMonitoring.recordId")}
            value={row.failedRecord ?? missing}
            valueClassName="font-mono text-xs"
          />
          <DetailsDialogItem label={t("alertsMonitoring.retryCount")} value={String(row.retryCount ?? 0)} />
          <DetailsDialogItem
            wide
            label={t("alertsMonitoring.errorMessage")}
            value={row.errorMessage ?? t("alertsMonitoring.noErrorMessageCaptured")}
          />
        </DetailsDialogGrid>
      </DetailsDialogSection>
    );
  }

  if (row.category === "LOW_STOCK") {
    return (
      <DetailsDialogSection icon={ShieldAlert} title={t("alertsMonitoring.lowStockDetails")}>
        <DetailsDialogGrid>
          <DetailsDialogItem label={t("alertsMonitoring.currentStock")} value={row.currentValue} valueClassName="font-mono tabular-nums" />
          <DetailsDialogItem label={t("alertsMonitoring.threshold")} value={row.threshold} valueClassName="font-mono tabular-nums" />
        </DetailsDialogGrid>
      </DetailsDialogSection>
    );
  }

  return null;
}
