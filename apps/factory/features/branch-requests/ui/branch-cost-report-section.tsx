"use client";

import * as React from "react";
import { Download, FileSpreadsheet, PieChart } from "lucide-react";
import type { LocationResponse, Sku } from "@maharaja/api/factory";
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { DataTableScroll, FieldBlock, FormGrid, Metric, MetricGrid, SectionCard, StatusBanner, TableEmptyRow } from "@/components";
import { formatGrams, formatMoney, useFactoryTranslation } from "@/lib";
import { useBranchCostReport } from "../application/use-branch-cost-report";

/** PRD BR-009: branch cost report aggregated by SKU and period, exportable as PDF/Excel/CSV. */
export function BranchCostReportSection({ skus, branches }: { skus: Sku[]; branches: LocationResponse[] }) {
  const { t } = useFactoryTranslation();
  const skuLabel = React.useCallback(
    (skuId: string) => {
      const sku = skus.find((row) => row.id === skuId);
      return sku ? `${sku.code} - ${sku.nameEn}` : skuId;
    },
    [skus],
  );
  const report = useBranchCostReport(skuLabel);

  return (
    <SectionCard
      icon={PieChart}
      title={t("Branch Cost Report", "تقرير تكلفة الفروع")}
      description={t("Dispatched branch cost aggregated by SKU across a date period.", "تكلفة الفروع المُرسَلة مجمعة حسب الصنف خلال فترة زمنية.")}
    >
      <FormGrid columns={4}>
        <FieldBlock label={t("From date", "من تاريخ")}>
          <Input type="date" dir="ltr" value={report.from} onChange={(event) => report.setFrom(event.target.value)} />
        </FieldBlock>
        <FieldBlock label={t("To date", "إلى تاريخ")}>
          <Input type="date" dir="ltr" value={report.to} onChange={(event) => report.setTo(event.target.value)} />
        </FieldBlock>
        <FieldBlock label={t("branchRequests.branch")}>
          <Select value={report.branchLocationId} onValueChange={report.setBranchLocationId}>
            <SelectTrigger aria-label={t("branchRequests.branch")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("All branches", "كل الفروع")}</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>{branch.code} - {branch.nameEn}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldBlock>
        <div className="flex items-end gap-2">
          <Button variant="outline" size="sm" onClick={report.exportCsv} disabled={report.busy || report.rows.length === 0}>
            <Download className="size-3.5" />
            CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => void report.exportXlsx()} disabled={report.busy || report.rows.length === 0}>
            <FileSpreadsheet className="size-3.5" />
            {t("documentsFinance.exportExcel")}
          </Button>
          <Button size="sm" onClick={() => void report.exportPdf()} disabled={report.busy || report.rows.length === 0}>
            <Download className="size-3.5" />
            {t("documentsFinance.exportPdf")}
          </Button>
        </div>
      </FormGrid>

      {report.error ? <StatusBanner tone="danger" title={t("Report failed to load", "فشل تحميل التقرير")} description={report.error} className="mt-4" /> : null}

      <MetricGrid columns={2} className="mt-4">
        <Metric icon={PieChart} label={t("branchRequests.totalCost")} value={report.report ? formatMoney(report.report.totalCost) : "-"} />
        <Metric icon={PieChart} label={t("SKUs with dispatched cost", "الأصناف ذات التكلفة المُرسَلة")} value={String(report.rows.length)} />
      </MetricGrid>

      <div className="mt-4">
        <DataTableScroll>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="ps-4">{t("SKU", "الصنف")}</TableHead>
                <TableHead>{t("Total Quantity", "الكمية الإجمالية")}</TableHead>
                <TableHead>{t("branchRequests.totalCost")}</TableHead>
                <TableHead>{t("Request Count", "عدد الطلبات")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((row) => (
                <TableRow key={row.skuId}>
                  <TableCell className="ps-4 text-xs">{row.skuLabel}</TableCell>
                  <TableCell className="font-mono text-xs">{formatGrams(row.totalQuantityG)}</TableCell>
                  <TableCell className="font-mono text-xs font-semibold">{formatMoney(row.totalCost)}</TableCell>
                  <TableCell className="font-mono text-xs">{row.requestCount}</TableCell>
                </TableRow>
              ))}
              {report.status === "ready" && report.rows.length === 0 ? (
                <TableEmptyRow colSpan={4} message={t("No dispatched branch cost in this period.", "لا توجد تكلفة فروع مُرسَلة في هذه الفترة.")} />
              ) : null}
            </TableBody>
          </Table>
        </DataTableScroll>
      </div>
    </SectionCard>
  );
}
