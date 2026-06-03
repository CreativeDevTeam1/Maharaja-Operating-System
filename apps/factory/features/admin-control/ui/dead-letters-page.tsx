"use client";

import * as React from "react";
import { AlertTriangle, Eye, RotateCcw } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Textarea } from "@maharaja/ui";
import { ConfirmDialog, DataTableScroll, FieldBlock, PageContainer, PageError, PageHeader, PageLoading, SectionCard, StatusBanner, StickyActionsCell, StickyActionsHead, TableEmptyRow } from "@/components";
import { useFactoryTranslation } from "@/lib";
import { useDeadLettersAdmin } from "../application/use-admin-control";

export function DeadLettersPage() {
  const { t } = useFactoryTranslation();
  const deadLetters = useDeadLettersAdmin();
  const [retryId, setRetryId] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  if (deadLetters.status === "loading") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (deadLetters.status === "error") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageError title={t("admin.deadLettersLoadFailed", "Dead letters could not be loaded")} message={deadLetters.error ?? ""} /></ProtectedRoute>;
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
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <PageHeader icon={AlertTriangle} iconTone="danger" title={t("admin.deadLettersTitle", "Dead-Letter Queue")} description={t("admin.deadLettersDescription", "Inspect failed outbound integration messages and retry them manually.")} />

        {actionError ? <StatusBanner tone="danger" title={t("admin.retryFailed", "Retry failed")} description={actionError} /> : null}

        <SectionCard icon={AlertTriangle} title={t("admin.deadLetters", "Dead letters")} description={t("admin.deadLettersListDescription", "Failed messages returned by /api/factory/admin/dead-letters.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("admin.destination", "Destination")}</TableHead>
                  <TableHead>{t("admin.record", "Record")}</TableHead>
                  <TableHead>{t("admin.attempts", "Attempts")}</TableHead>
                  <TableHead>{t("admin.error", "Error")}</TableHead>
                  <TableHead>{t("admin.deadLetteredAt", "Dead-lettered at")}</TableHead>
                  <StickyActionsHead minWidth="10rem">{t("admin.actions", "Actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deadLetters.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4">{row.destination}</TableCell>
                    <TableCell className="font-mono text-xs">{row.recordType} / {row.recordId}</TableCell>
                    <TableCell className="font-mono text-xs">{row.attemptCount}</TableCell>
                    <TableCell className="max-w-96 truncate text-xs text-muted-foreground">{row.finalError}</TableCell>
                    <TableCell className="font-mono text-xs">{row.deadLetteredAt}</TableCell>
                    <StickyActionsCell>
                      <Button size="xs" variant="outline" onClick={() => void deadLetters.select(row.id)}><Eye className="size-3" />{t("admin.view", "View")}</Button>
                      <Button size="xs" variant="destructive" onClick={() => setRetryId(row.id)}><RotateCcw className="size-3" />{t("admin.retry", "Retry")}</Button>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {deadLetters.rows.length === 0 ? <TableEmptyRow colSpan={6} message={t("admin.noDeadLetters", "No dead letters found.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        {deadLetters.selected ? (
          <SectionCard icon={Eye} title={t("admin.deadLetterDetail", "Dead-letter Detail")} description={deadLetters.selected.id}>
            <FieldBlock label={t("admin.payloadJson", "Payload JSON")}>
              <Textarea readOnly value={deadLetters.selected.payloadJson} className="min-h-48 font-mono text-xs" />
            </FieldBlock>
          </SectionCard>
        ) : null}

        <ConfirmDialog
          open={Boolean(retryId)}
          onOpenChange={(open) => setRetryId(open ? retryId : null)}
          title={t("admin.retryDeadLetter", "Retry dead letter")}
          description={t("admin.retryDeadLetterDescription", "Requeue this failed outbound message?")}
          confirmLabel={t("admin.retry", "Retry")}
          cancelLabel={t("goodsReceipts.cancel")}
          variant="destructive"
          onConfirm={retrySelected}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
