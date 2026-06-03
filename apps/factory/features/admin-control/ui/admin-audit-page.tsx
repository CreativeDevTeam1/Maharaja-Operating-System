"use client";

import { Activity, AlertTriangle, ClipboardList, Gauge, ShieldCheck } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { DataTableScroll, Metric, MetricGrid, PageContainer, PageError, PageHeader, PageLoading, SectionCard, TableEmptyRow } from "@/components";
import { formatGrams, formatMoney, formatNumber, useFactoryTranslation } from "@/lib";
import { useAdminAudit } from "../application/use-admin-control";

export function AdminAuditPage() {
  const { t } = useFactoryTranslation();
  const admin = useAdminAudit();

  if (admin.status === "loading") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (admin.status === "error") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageError title={t("admin.auditLoadFailed", "Admin dashboard could not be loaded")} message={admin.error ?? ""} /></ProtectedRoute>;
  }

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <PageHeader
          icon={Gauge}
          iconTone="primary"
          title={t("admin.auditTitle", "Admin Dashboard & Audit")}
          description={t("admin.auditDescription", "Factory-wide control metrics and immutable audit events.")}
        />

        {admin.dashboard ? (
          <SectionCard icon={Gauge} title={t("admin.kpis", "Dashboard KPIs")} description={t("admin.kpisDescription", "Summary returned by /api/factory/admin/dashboard.")}>
            <MetricGrid columns={4}>
              <Metric icon={ShieldCheck} label={t("admin.inventoryValue", "Inventory value")} value={formatMoney(admin.dashboard.inventoryValue)} />
              <Metric icon={Activity} label={t("admin.currentStock", "Current stock")} value={formatGrams(admin.dashboard.currentStockG)} />
              <Metric icon={ClipboardList} label={t("admin.pendingApprovals", "Pending approvals")} value={formatNumber(admin.dashboard.pendingApprovalCount)} tone={admin.dashboard.pendingApprovalCount ? "warning" : "success"} />
              <Metric icon={AlertTriangle} label={t("admin.discrepancies", "Discrepancies")} value={formatNumber(admin.dashboard.discrepancyCount)} tone={admin.dashboard.discrepancyCount ? "danger" : "success"} />
            </MetricGrid>
          </SectionCard>
        ) : null}

        <SectionCard icon={ClipboardList} title={t("admin.auditLog", "Audit Log")} description={t("admin.auditLogDescription", "Latest audit records from the backend audit endpoint.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("admin.action", "Action")}</TableHead>
                  <TableHead>{t("admin.area", "Area")}</TableHead>
                  <TableHead>{t("admin.entity", "Entity")}</TableHead>
                  <TableHead>{t("admin.actor", "Actor")}</TableHead>
                  <TableHead>{t("admin.selfApproval", "Self approval")}</TableHead>
                  <TableHead>{t("admin.occurredAt", "Occurred at")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(admin.audit?.items ?? []).map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-medium">{row.action}</TableCell>
                    <TableCell>{row.area}</TableCell>
                    <TableCell className="font-mono text-xs">{row.affectedEntity} / {row.affectedId}</TableCell>
                    <TableCell className="font-mono text-xs">{row.actorId ?? "-"}</TableCell>
                    <TableCell>{row.isSelfApproval ? t("admin.yes", "Yes") : t("admin.no", "No")}</TableCell>
                    <TableCell className="font-mono text-xs">{row.occurredAt}</TableCell>
                  </TableRow>
                ))}
                {(admin.audit?.items.length ?? 0) === 0 ? <TableEmptyRow colSpan={6} message={t("admin.noAudit", "No audit events found.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
