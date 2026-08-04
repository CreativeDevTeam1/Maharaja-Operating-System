"use client";

import * as React from "react";
import { FileWarning, GitMerge } from "lucide-react";
import {
  Badge,
  CardHeaderFilters,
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
  TableStateRow,
} from "@maharaja/ui";
import { DataTableScroll, PageContainer, PageHeader, SectionCard } from "@/components";
import { formatGrams, shortId, toneBadge, useFactoryTranslation, useLocationNames, userName } from "../../../lib";
import { skusApi } from "@/lib/api";
import type { Sku } from "@maharaja/api/factory";
import { useBranchDiscrepancyReport } from "../application/use-branch-discrepancy-report";

const ALL_STATUSES = "__all__";

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function statusTone(status: string): "success" | "warning" | "info" {
  if (status === "DISCREPANCY_REVIEW") return "warning";
  if (status === "CLOSED") return "success";
  return "info";
}

export function BranchDiscrepancyReportPage() {
  const { t, dir } = useFactoryTranslation();
  const { resolve: resolveLocation } = useLocationNames();
  const report = useBranchDiscrepancyReport();
  const [statusFilter, setStatusFilter] = React.useState(ALL_STATUSES);
  const [skuById, setSkuById] = React.useState<Map<string, Sku>>(new Map());
  const [closedByNames, setClosedByNames] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    let active = true;
    skusApi.list({ includeInactive: true }).then((skus) => {
      if (active) setSkuById(new Map(skus.map((sku) => [sku.id, sku])));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  React.useEffect(() => {
    let active = true;
    const ids = Array.from(new Set(report.rows.map((row) => row.closedByUserId).filter((id): id is string => Boolean(id))));
    if (ids.length === 0) return;
    Promise.all(ids.map(async (id) => [id, await userName(id)] as const)).then((pairs) => {
      if (active) setClosedByNames(Object.fromEntries(pairs));
    }).catch(() => {});
    return () => { active = false; };
  }, [report.rows]);

  const filtered = React.useMemo(
    () => statusFilter === ALL_STATUSES ? report.rows : report.rows.filter((row) => row.status === statusFilter),
    [report.rows, statusFilter],
  );

  const openCount = report.rows.filter((row) => row.status === "DISCREPANCY_REVIEW").length;

  return (
    <PageContainer>
      <PageHeader
        icon={FileWarning}
        iconTone="warning"
        title={t("Branch Discrepancy Report", "تقرير اختلافات الفروع")}
        description={t(
          "Every branch dispatch where the received quantity ever differed from what was sent — open and resolved.",
          "كل عملية صرف لفرع اختلفت فيها الكمية المستلمة عمّا تم إرساله — المفتوحة والمحلولة.",
        )}
      />

      <SectionCard
        icon={GitMerge}
        title={t("Discrepancy history", "سجل الاختلافات")}
        description={t(
          `${filtered.length} line(s) shown, ${openCount} still open.`,
          `${filtered.length} سطر معروض، ${openCount} لا يزال مفتوحًا.`,
        )}
        headerActions={
          <CardHeaderFilters aria-label={t("Filters", "التصفية")}>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 bg-background" aria-label={t("Status filter", "تصفية الحالة")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_STATUSES}>{t("All statuses", "كل الحالات")}</SelectItem>
                <SelectItem value="DISCREPANCY_REVIEW">{t("Open", "مفتوح")}</SelectItem>
                <SelectItem value="CLOSED">{t("Resolved", "محلول")}</SelectItem>
              </SelectContent>
            </Select>
          </CardHeaderFilters>
        }
        contentPadding="bare"
      >
        <DataTableScroll className="border-t border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="ps-4">{t("Request", "الطلب")}</TableHead>
                <TableHead>{t("branchDistribution.branchName")}</TableHead>
                <TableHead>{t("generalManager.sku")}</TableHead>
                <TableHead className="text-end">{t("branchDistribution.dispatchedQuantity")}</TableHead>
                <TableHead className="text-end">{t("branchDistribution.receivedQuantity")}</TableHead>
                <TableHead className="text-end">{t("Variance", "الفرق")}</TableHead>
                <TableHead>{t("branchDistribution.status")}</TableHead>
                <TableHead>{t("Resolution note", "ملاحظة الحل")}</TableHead>
                <TableHead>{t("Closed by", "أُغلق بواسطة")}</TableHead>
                <TableHead className="pe-4">{t("Closed at", "تاريخ الإغلاق")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.status === "loading" ? (
                <TableStateRow colSpan={10} state="loading">{t("common.loadingRows")}</TableStateRow>
              ) : null}
              {report.status === "error" ? (
                <TableStateRow colSpan={10} state="error">{report.error}</TableStateRow>
              ) : null}
              {report.status === "ready" && filtered.length === 0 ? (
                <TableStateRow colSpan={10}>{t("No discrepancies match this filter.", "لا توجد اختلافات مطابقة لهذا الفلتر.")}</TableStateRow>
              ) : null}
              {filtered.map((row) => {
                const sku = skuById.get(row.skuId);
                return (
                  <TableRow key={row.lineId}>
                    <TableCell className="ps-4 font-mono text-xs">
                      {row.externalRequestNumber ?? shortId(row.requestId, "BR")}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{resolveLocation(row.branchLocationId)}</TableCell>
                    <TableCell className="text-xs">
                      <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                        {sku?.code ?? shortId(row.skuId, "SKU")}
                      </span>
                      {sku ? <span className="ms-2">{sku.nameEn}</span> : null}
                    </TableCell>
                    <TableCell className="text-end font-mono text-xs tabular-nums">
                      <span dir="ltr">{formatGrams(row.dispatchedQtyG)}</span>
                    </TableCell>
                    <TableCell className="text-end font-mono text-xs tabular-nums">
                      <span dir="ltr">{formatGrams(row.receivedQtyG)}</span>
                    </TableCell>
                    <TableCell className="text-end font-mono text-xs font-semibold tabular-nums text-danger-foreground">
                      <span dir="ltr">{formatGrams(Math.abs(row.varianceQtyG))} ({Math.abs(row.variancePercent).toFixed(1)}%)</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={toneBadge[statusTone(row.status)]}>{row.status}</Badge>
                    </TableCell>
                    <TableCell className="max-w-64 text-xs text-muted-foreground">
                      {row.resolutionNote ?? t("Not yet resolved", "لم يُحل بعد")}
                    </TableCell>
                    <TableCell className="text-xs">
                      {row.closedByUserId ? closedByNames[row.closedByUserId] ?? "…" : "—"}
                    </TableCell>
                    <TableCell className="pe-4 text-xs text-muted-foreground" dir="ltr">
                      {formatDateTime(row.closedAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </DataTableScroll>
      </SectionCard>
    </PageContainer>
  );
}
