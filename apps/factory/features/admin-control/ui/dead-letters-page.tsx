"use client";

import * as React from "react";
import {
  AlertTriangle,
  Braces,
  Clock3,
  Database,
  Eye,
  FileText,
  Hash,
  Mail,
  RefreshCcw,
  RotateCcw,
  Send,
  UserRound,
  X,
} from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import type { DeadLetterDetail } from "@maharaja/api/factory";
import {
  Badge,
  Button,
  DetailCard,
  DetailsPopoverGrid,
  DetailsPopoverItem,
  DetailsPopoverSection,
  DetailsPopoverState,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { ConfirmDialog, DataTableScroll, PageContainer, PageError, PageHeader, PageLoading, SectionCard, StatusBanner, TableActionButton, TableActionCell, TableActionHead, TableEmptyRow, TablePagination } from "@/components";
import { useFactoryTranslation, usePagination, type FactoryTranslator } from "@/lib";
import { useDeadLettersAdmin } from "../application/use-admin-control";

function formatPayload(payload: string) {
  try {
    return JSON.stringify(JSON.parse(payload), null, 2);
  } catch {
    return payload;
  }
}

function DeadLetterDetails({ detail, t }: { detail: DeadLetterDetail; t: FactoryTranslator }) {
  const wasRetried = Boolean(detail.manuallyRetriedAt);

  return (
    <>
      <DetailsPopoverSection className="mt-0" title={t("admin.deliveryOverview")} icon={Database}>
        <DetailsPopoverGrid>
          <DetailsPopoverItem icon={Mail} label={t("admin.messageId")} value={<bdi>{detail.originalMessageId}</bdi>} valueClassName="font-mono text-xs" />
          <DetailsPopoverItem icon={Send} label={t("admin.queueName")} value={detail.destination} />
          <DetailsPopoverItem icon={RefreshCcw} label={t("admin.retryCount")} value={detail.attemptCount} valueClassName="font-mono tabular-nums" />
          <DetailsPopoverItem
            icon={Database}
            label={t("admin.processingStatus")}
            value={<Badge variant={wasRetried ? "success" : "warning"}>{wasRetried ? t("admin.retried") : t("admin.awaitingRetry")}</Badge>}
          />
          <DetailsPopoverItem
            icon={Clock3}
            label={t("admin.failureTimestamp")}
            value={<time dateTime={detail.deadLetteredAt}><bdi>{detail.deadLetteredAt}</bdi></time>}
            valueClassName="font-mono text-xs"
          />
          <DetailsPopoverItem wide icon={AlertTriangle} label={t("admin.errorReason")} value={detail.finalError} valueClassName="text-danger-foreground" />
        </DetailsPopoverGrid>
      </DetailsPopoverSection>

      <DetailsPopoverSection
        title={t("admin.payloadSummary")}
        description={t("admin.payloadDescription")}
        icon={Braces}
      >
        <DetailCard className="overflow-hidden border-border">
          <pre
            dir="ltr"
            className="max-h-56 overflow-auto whitespace-pre-wrap break-words bg-card p-4 text-left font-mono text-xs leading-relaxed text-card-foreground"
          >
            {formatPayload(detail.payloadJson)}
          </pre>
        </DetailCard>
      </DetailsPopoverSection>

      <DetailsPopoverSection
        title={t("admin.additionalMetadata")}
        description={t("admin.metadataDescription")}
        icon={FileText}
      >
        <DetailsPopoverGrid>
          <DetailsPopoverItem icon={Hash} label={t("admin.deadLetterId")} value={<bdi>{detail.id}</bdi>} valueClassName="font-mono text-xs" />
          <DetailsPopoverItem icon={FileText} label={t("admin.recordType")} value={detail.recordType} />
          <DetailsPopoverItem icon={Hash} label={t("admin.recordId")} value={<bdi>{detail.recordId}</bdi>} valueClassName="font-mono text-xs" />
          <DetailsPopoverItem
            icon={Clock3}
            label={t("admin.originalCreatedAt")}
            value={<time dateTime={detail.originalCreatedAt}><bdi>{detail.originalCreatedAt}</bdi></time>}
            valueClassName="font-mono text-xs"
          />
          <DetailsPopoverItem
            icon={RefreshCcw}
            label={t("admin.manuallyRetriedAt")}
            value={detail.manuallyRetriedAt ? <time dateTime={detail.manuallyRetriedAt}><bdi>{detail.manuallyRetriedAt}</bdi></time> : t("admin.notAvailable")}
            valueClassName="font-mono text-xs"
          />
          <DetailsPopoverItem icon={UserRound} label={t("admin.retriedBy")} value={detail.manuallyRetriedByUserId ? <bdi>{detail.manuallyRetriedByUserId}</bdi> : t("admin.notAvailable")} valueClassName="font-mono text-xs" />
        </DetailsPopoverGrid>
      </DetailsPopoverSection>
    </>
  );
}

export function DeadLettersPage() {
  const { t, dir } = useFactoryTranslation();
  const deadLetters = useDeadLettersAdmin();
  const pagination = usePagination(deadLetters.rows ?? []);
  const [retryId, setRetryId] = React.useState<string | null>(null);
  const [detailsId, setDetailsId] = React.useState<string | null>(null);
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

  function setDetailsOpen(id: string, open: boolean) {
    if (open) {
      setDetailsId(id);
      void deadLetters.select(id);
      return;
    }

    if (detailsId === id) {
      setDetailsId(null);
      deadLetters.clearSelection();
    }
  }

  function closeDetails() {
    setDetailsId(null);
    deadLetters.clearSelection();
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
                  <TableActionHead actionCount={2}>{t("admin.actions")}</TableActionHead>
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
                    <TableActionCell actionCount={2}>
                      <Dialog open={detailsId === row.id} onOpenChange={(open) => setDetailsOpen(row.id, open)}>
                        <DialogTrigger asChild>
                          <TableActionButton data-record-view-trigger label={t("admin.view")}><Eye className="size-3" /></TableActionButton>
                        </DialogTrigger>
                        <DialogContent
                          dir={dir}
                          className="max-h-[min(42rem,calc(100dvh-2rem))] gap-0 overflow-hidden p-0 data-[size=default]:sm:max-w-3xl"
                          data-testid="dead-letter-details-dialog"
                        >
                          <DialogHeader className="shrink-0 border-b border-border bg-muted/20 px-4 py-3.5 pe-14">
                            <div className="min-w-0">
                              <DialogTitle className="text-base font-semibold leading-tight">{t("admin.deadLetterDetail")}</DialogTitle>
                              <DialogDescription className="mt-1 break-all text-xs">{row.originalMessageId}</DialogDescription>
                            </div>
                          </DialogHeader>
                          <DialogClose asChild>
                            <Button variant="ghost" size="icon-sm" className="absolute end-3 top-2.5 z-10" aria-label={t("admin.closeDetails")}>
                              <X aria-hidden="true" />
                            </Button>
                          </DialogClose>
                          <div data-slot="dead-letter-details-dialog-body" className="min-h-0 overflow-y-auto overscroll-contain p-4" tabIndex={0}>
                            {deadLetters.selectionStatus === "loading" ? (
                              <DetailsPopoverState state="loading" title={t("admin.loadingDetails")} />
                            ) : null}
                            {deadLetters.selectionStatus === "error" ? (
                              <DetailsPopoverState
                                state="error"
                                title={t("admin.detailsLoadFailed")}
                                description={deadLetters.selectionError}
                                action={
                                  <Button size="sm" variant="outline" onClick={() => void deadLetters.select(row.id)}>
                                    <RefreshCcw aria-hidden="true" />
                                    {t("admin.tryAgain")}
                                  </Button>
                                }
                              />
                            ) : null}
                            {deadLetters.selectionStatus === "ready" && deadLetters.selected?.id === row.id ? (
                              <DeadLetterDetails detail={deadLetters.selected} t={t} />
                            ) : null}
                          </div>
                        </DialogContent>
                      </Dialog>
                      <TableActionButton label={t("admin.retry")} variant="destructive" onClick={() => setRetryId(row.id)}><RotateCcw className="size-3" /></TableActionButton>
                    </TableActionCell>
                  </TableRow>
                ))}
                {deadLetters.rows.length === 0 ? <TableEmptyRow colSpan={6} message={t("admin.noDeadLetters")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={(page) => {
              closeDetails();
              pagination.setPage(page);
            }}
            onPageSizeChange={(pageSize) => {
              closeDetails();
              pagination.setPageSize(pageSize);
            }}
          />
          </>
        </SectionCard>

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
