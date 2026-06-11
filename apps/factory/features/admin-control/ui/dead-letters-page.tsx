"use client";

import * as React from "react";
import { AlertTriangle, Eye, RotateCcw } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Textarea } from "@maharaja/ui";
import { ConfirmDialog, DataTableScroll, FieldBlock, PageContainer, PageError, PageHeader, PageLoading, SectionCard, StatusBanner, StickyActionsCell, StickyActionsHead, TableActionButton, TableEmptyRow, TablePagination } from "@/components";
import { useFactoryTranslation, usePagination } from "@/lib";
import { useDeadLettersAdmin } from "../application/use-admin-control";

export function DeadLettersPage() {
  const { t } = useFactoryTranslation();
  const deadLetters = useDeadLettersAdmin();
  const pagination = usePagination(deadLetters.rows ?? []);
  const [retryId, setRetryId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  if (deadLetters.status === "loading") {
    return <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (deadLetters.status === "error") {
    return <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}><PageError title={t("admin.deadLettersLoadFailed")} message={deadLetters.error ?? ""} /></ProtectedRoute>;
  }

  async function retrySelected() {
    if (!retryId) return;
    setActionError(null);
    try {
      await deadLetters.retry(retryId);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Retry failed.");
    }
  }

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}>
      <PageContainer>
        <PageHeader icon={AlertTriangle} iconTone="danger" title={t("admin.deadLettersTitle")} description={t("admin.deadLettersDescription")} />

        {actionError ? <StatusBanner tone="danger" title={t("admin.retryFailed")} description={actionError} /> : null}

        <SectionCard icon={AlertTriangle} title={t("admin.deadLetters")} description={t("admin.deadLettersListDescription")} contentPadding="bare">
          <>
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("admin.destination")}</TableHead>
                  <TableHead>{t("admin.record")}</TableHead>
                  <TableHead>{t("admin.attempts")}</TableHead>
                  <TableHead>{t("admin.error")}</TableHead>
                  <TableHead>{t("admin.deadLetteredAt")}</TableHead>
                  <StickyActionsHead minWidth="10rem">{t("admin.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4">{row.destination}</TableCell>
                    <TableCell className="font-mono text-xs">{row.recordType} / {row.recordId}</TableCell>
                    <TableCell className="font-mono text-xs">{row.attemptCount}</TableCell>
                    <TableCell className="max-w-96 truncate text-xs text-muted-foreground">{row.finalError}</TableCell>
                    <TableCell className="font-mono text-xs">{row.deadLetteredAt}</TableCell>
                    <StickyActionsCell>
                      <TableActionButton label={t("admin.view")} onClick={() => void deadLetters.select(row.id)}><Eye className="size-3" /></TableActionButton>
                      <TableActionButton label={t("admin.retry")} variant="destructive" onClick={() => setRetryId(row.id)}><RotateCcw className="size-3" /></TableActionButton>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {deadLetters.rows.length === 0 ? <TableEmptyRow colSpan={6} message={t("admin.noDeadLetters")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} />
          </>
        </SectionCard>

        {deadLetters.selected ? (
          <SectionCard icon={Eye} title={t("admin.deadLetterDetail")} description={deadLetters.selected.id}>
            <FieldBlock label={t("admin.payloadJson")}>
              <Textarea readOnly value={deadLetters.selected.payloadJson} className="min-h-48 font-mono text-xs" />
            </FieldBlock>
          </SectionCard>
        ) : null}

        <ConfirmDialog
          open={Boolean(retryId)}
          onOpenChange={(open) => setRetryId(open ? retryId : null)}
          title={t("admin.retryDeadLetter")}
          description={t("admin.retryDeadLetterDescription")}
          confirmLabel={t("admin.retry")}
          cancelLabel={t("goodsReceipts.cancel")}
          variant="destructive"
          onConfirm={retrySelected}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
