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
    return <ProtectedRoute check={{ roles: ["general_manager", "factory_admin", "inventory_manager"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (admin.status === "error") {
    return <ProtectedRoute check={{ roles: ["general_manager", "factory_admin", "inventory_manager"] }}><PageError title={t("admin.auditLoadFailed")} message={admin.error ?? ""} /></ProtectedRoute>;
  }

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "factory_admin", "inventory_manager"] }}>
      <PageContainer>
        <PageHeader
          icon={Gauge}
          iconTone="primary"
          title={t("admin.auditTitle")}
          description={t("admin.auditDescription")}
        />

        {admin.dashboard ? (
          <SectionCard icon={Gauge} title={t("admin.kpis")} description={t("admin.kpisDescription")}>
            <MetricGrid columns={4}>
              <Metric icon={ShieldCheck} label={t("admin.inventoryValue")} value={formatMoney(admin.dashboard.inventoryValue)} />
              <Metric icon={Activity} label={t("admin.currentStock")} value={formatGrams(admin.dashboard.currentStockG)} />
              <Metric icon={ClipboardList} label={t("admin.pendingApprovals")} value={formatNumber(admin.dashboard.pendingApprovalCount)} tone={admin.dashboard.pendingApprovalCount ? "warning" : "success"} />
              <Metric icon={AlertTriangle} label={t("admin.discrepancies")} value={formatNumber(admin.dashboard.discrepancyCount)} tone={admin.dashboard.discrepancyCount ? "danger" : "success"} />
            </MetricGrid>
          </SectionCard>
        ) : null}

        <SectionCard icon={ClipboardList} title={t("admin.auditLog")} description={t("admin.auditLogDescription")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("admin.action")}</TableHead>
                  <TableHead>{t("admin.area")}</TableHead>
                  <TableHead>{t("admin.entity")}</TableHead>
                  <TableHead>{t("admin.actor")}</TableHead>
                  <TableHead>{t("admin.selfApproval")}</TableHead>
                  <TableHead>{t("admin.occurredAt")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(admin.audit?.items ?? []).map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-medium">{row.action}</TableCell>
                    <TableCell>{row.area}</TableCell>
                    <TableCell className="font-mono text-xs">{row.affectedEntity} / {row.affectedId}</TableCell>
                    <TableCell className="font-mono text-xs">{row.actorId ?? "-"}</TableCell>
                    <TableCell>{row.isSelfApproval ? t("admin.yes") : t("admin.no")}</TableCell>
                    <TableCell className="font-mono text-xs">{row.occurredAt}</TableCell>
                  </TableRow>
                ))}
                {(admin.audit?.items.length ?? 0) === 0 ? <TableEmptyRow colSpan={6} message={t("admin.noAudit")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
