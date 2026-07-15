"use client";

import * as React from "react";
import type { BranchCostReportSummaryResponse } from "@maharaja/api/factory";
import { branchRequestsApi, reportExportApi } from "@/lib/api";

function firstOfMonth(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function createDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

const EXPORT_COLUMNS = [
  { key: "skuLabel", labelEn: "SKU", labelAr: "الصنف" },
  { key: "totalQuantityG", labelEn: "Total Quantity (g)", labelAr: "الكمية الإجمالية (جم)" },
  { key: "totalCost", labelEn: "Total Cost (EGP)", labelAr: "التكلفة الإجمالية (جنيه)" },
  { key: "requestCount", labelEn: "Request Count", labelAr: "عدد الطلبات" },
];

export function useBranchCostReport(skuLabel: (skuId: string) => string) {
  const [from, setFrom] = React.useState(firstOfMonth());
  const [to, setTo] = React.useState(today());
  const [branchLocationId, setBranchLocationId] = React.useState("all");
  const [report, setReport] = React.useState<BranchCostReportSummaryResponse | null>(null);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const result = await branchRequestsApi.costReportSummary({
        from: from ? new Date(from).toISOString() : undefined,
        to: to ? new Date(`${to}T23:59:59.999Z`).toISOString() : undefined,
        branchLocationId: branchLocationId === "all" ? undefined : branchLocationId,
      });
      setReport(result);
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to load branch cost report.");
      setStatus("error");
    }
  }, [from, to, branchLocationId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const rows = React.useMemo(
    () => (report?.lines ?? []).map((line) => ({ ...line, skuLabel: skuLabel(line.skuId) })),
    [report, skuLabel],
  );

  const exportRows = React.useCallback(() => rows.map((row) => EXPORT_COLUMNS.map((column) => String((row as Record<string, unknown>)[column.key]))), [rows]);

  const exportCsv = React.useCallback(() => {
    const csv = [
      EXPORT_COLUMNS.map((c) => c.labelEn).join(","),
      ...exportRows().map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    createDownload(new Blob([csv], { type: "text/csv;charset=utf-8" }), "branch-cost-report.csv");
  }, [exportRows]);

  const exportXlsx = React.useCallback(async () => {
    setBusy(true);
    try {
      const blob = await reportExportApi.xlsx({
        titleEn: "Branch Cost Report",
        titleAr: "تقرير تكلفة الفروع",
        columns: EXPORT_COLUMNS,
        rows: exportRows(),
      });
      createDownload(blob, "branch-cost-report.xlsx");
    } finally {
      setBusy(false);
    }
  }, [exportRows]);

  const exportPdf = React.useCallback(async () => {
    setBusy(true);
    try {
      const blob = await reportExportApi.pdf({
        titleEn: "Branch Cost Report",
        titleAr: "تقرير تكلفة الفروع",
        columns: EXPORT_COLUMNS,
        rows: exportRows(),
      });
      createDownload(blob, "branch-cost-report.pdf");
    } finally {
      setBusy(false);
    }
  }, [exportRows]);

  return {
    from,
    setFrom,
    to,
    setTo,
    branchLocationId,
    setBranchLocationId,
    report,
    rows,
    status,
    error,
    busy,
    reload: load,
    exportCsv,
    exportXlsx,
    exportPdf,
  };
}
