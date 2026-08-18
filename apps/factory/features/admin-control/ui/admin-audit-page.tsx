"use client";

import { ClipboardList } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { DataTableScroll, PageContainer, PageError, PageHeader, PageLoading, SectionCard, TableEmptyRow } from "@/components";
import { backendValueLabel, useFactoryTranslation } from "@/lib";
import { useAdminAudit } from "../application/use-admin-control";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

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
          icon={ClipboardList}
          iconTone="primary"
          title={t("admin.auditTitle")}
          description={t("admin.auditDescription")}
        />

        <SectionCard icon={ClipboardList} title={t("admin.auditLog")} description={t("admin.auditLogDescription")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("admin.action")}</TableHead>
                  <TableHead>{t("admin.area")}</TableHead>
                  <TableHead>{t("admin.entity")}</TableHead>
                  <TableHead>{t("admin.actor")}</TableHead>
                  <TableHead>{t("admin.documentDetails")}</TableHead>
                  <TableHead>{t("admin.selfApproval")}</TableHead>
                  <TableHead>{t("admin.occurredAt")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(admin.audit?.items ?? []).map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-medium">{row.action}</TableCell>
                    <TableCell>{backendValueLabel(row.area, t)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.affectedEntity} / {row.affectedId}</TableCell>
                    <TableCell>
                      <p className="font-medium">{row.actorName ?? "-"}</p>
                      {row.actorId ? <p className="font-mono text-xs text-muted-foreground">{row.actorId}</p> : null}
                    </TableCell>
                    <TableCell>
                      {row.documentDate ? (
                        <div className="min-w-40">
                          <p className="font-medium">{row.reference ?? "-"}</p>
                          <p className="text-xs text-muted-foreground">
                            {t("admin.invoiceDate")}: {formatDate(row.documentDate)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {row.backdatedDays
                              ? t("admin.backdatedByDays", { count: row.backdatedDays })
                              : t("admin.recordedSameDay")}
                          </p>
                        </div>
                      ) : "-"}
                    </TableCell>
                    <TableCell>{row.isSelfApproval ? t("admin.yes") : t("admin.no")}</TableCell>
                    <TableCell className="font-mono text-xs">{formatDateTime(row.occurredAt)}</TableCell>
                  </TableRow>
                ))}
                {(admin.audit?.items.length ?? 0) === 0 ? <TableEmptyRow colSpan={7} message={t("admin.noAudit")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
