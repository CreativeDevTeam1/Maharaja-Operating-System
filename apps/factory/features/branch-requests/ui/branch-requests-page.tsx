"use client";

import * as React from "react";
import { Building2, CheckCircle2, Eye, Plus, XCircle } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Textarea } from "@maharaja/ui";
import { DataTableScroll, FieldBlock, FormGrid, Metric, MetricGrid, PageContainer, PageError, PageHeader, PageLoading, SectionCard, StatusBanner, StickyActionsCell, StickyActionsHead, TableActionButton, TableEmptyRow, TablePagination } from "@/components";
import { formatGrams, formatMoney, useFactoryTranslation, usePagination } from "@/lib";
import { useBranchRequestsWorkspace } from "../application/use-branch-requests-workspace";
import { BranchCostReportSection } from "./branch-cost-report-section";

const dispatchable = new Set(["APPROVED_FULL", "APPROVED_PARTIAL"]);

export function BranchRequestsPage() {
  const { t } = useFactoryTranslation();
  const workspace = useBranchRequestsWorkspace();
  const pagination = usePagination(workspace.rows ?? []);
  const [decisionReason, setDecisionReason] = React.useState("");

  if (workspace.status === "loading") {
    return <ProtectedRoute check={{ roles: ["general_manager"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (workspace.status === "error") {
    return <ProtectedRoute check={{ roles: ["general_manager"] }}><PageError title={t("branchRequests.loadFailed")} message={workspace.error} /></ProtectedRoute>;
  }

  return (
    <ProtectedRoute check={{ roles: ["general_manager"] }}>
      <PageContainer>
        <PageHeader
          icon={Building2}
          iconTone="primary"
          title={t("branchRequests.title")}
          description={t("branchRequests.description")}
          actions={<Button size="sm" disabled={!workspace.canCreate} onClick={() => void workspace.create()}><Plus className="size-3.5" />{t("branchRequests.create")}</Button>}
        />

        {workspace.actionError ? <StatusBanner tone="danger" title={t("branchRequests.actionFailed")} description={workspace.actionError} /> : null}

        <SectionCard icon={Plus} title={t("branchRequests.createTitle")} description={t("branchRequests.createDescription")}>
          <FormGrid columns={4}>
            <FieldBlock label={t("branchRequests.branch")} required>
              <Select value={workspace.draft.branchLocationId} onValueChange={(branchLocationId) => workspace.setDraft({ branchLocationId })}>
                <SelectTrigger aria-label={t("branchRequests.branch")}><SelectValue /></SelectTrigger>
                <SelectContent>{workspace.branches.map((branch) => <SelectItem key={branch.id} value={branch.id}>{branch.code} - {branch.nameEn}</SelectItem>)}</SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("branchRequests.externalNumber")}><Input value={workspace.draft.externalRequestNumber} onChange={(event) => workspace.setDraft({ externalRequestNumber: event.target.value })} /></FieldBlock>
            <FieldBlock label={t("branchRequests.sku")} required>
              <Select value={workspace.draft.skuId} onValueChange={(skuId) => workspace.setDraft({ skuId })}>
                <SelectTrigger aria-label={t("branchRequests.sku")}><SelectValue /></SelectTrigger>
                <SelectContent>{workspace.skus.map((sku) => <SelectItem key={sku.id} value={sku.id}>{sku.code} - {sku.nameEn}</SelectItem>)}</SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("branchRequests.needBy")} required><Input type="datetime-local" value={workspace.draft.needByDate} onChange={(event) => workspace.setDraft({ needByDate: event.target.value })} /></FieldBlock>
            <FieldBlock label={t("branchRequests.quantityG")} required><Input type="number" min="1" step="1" value={workspace.draft.requestedQtyG} onChange={(event) => workspace.setDraft({ requestedQtyG: event.target.value })} /></FieldBlock>
          </FormGrid>
        </SectionCard>

        <SectionCard icon={CheckCircle2} title={t("branchRequests.decisionReason", "Branch decision reason")} description={t("branchRequests.decisionReasonHint", "Required for partial approvals and rejections.")}>
          <FieldBlock label={t("branchRequests.decisionReason", "Decision reason")} required>
            <Textarea className="min-h-24" value={decisionReason} onChange={(event) => setDecisionReason(event.target.value)} placeholder={t("branchRequests.decisionReasonPlaceholder", "Reason for the GM decision")} />
          </FieldBlock>
        </SectionCard>

        <SectionCard icon={Building2} title={t("branchRequests.listTitle")} description={t("branchRequests.listDescription")} contentPadding="bare">
          <>
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("branchRequests.request")}</TableHead>
                  <TableHead>{t("branchRequests.branch")}</TableHead>
                  <TableHead>{t("branchRequests.status")}</TableHead>
                  <TableHead>{t("branchRequests.lines")}</TableHead>
                  <StickyActionsHead minWidth="18rem">{t("branchRequests.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-mono text-xs">{row.id}</TableCell>
                    <TableCell>{row.externalRequestNumber ?? workspace.branchName(row.branchLocationId)}</TableCell>
                    <TableCell>{row.status}</TableCell>
                    <TableCell>
                      <div className="space-y-2">
                        {row.lines.map((line) => (
                          <div key={line.id} className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono">{line.skuId}</span>
                            <span>{formatGrams(line.requestedQtyG)}</span>
                            <Input className="h-8 w-28" type="number" min="0" value={workspace.partialQty[line.id] ?? String(line.requestedQtyG)} onChange={(event) => workspace.setPartialQty(line.id, event.target.value)} aria-label={t("branchRequests.approvedQty")} />
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <StickyActionsCell>
                      <TableActionButton label={t("branchRequests.availability")} onClick={() => void workspace.loadAvailability(row.id)}><Eye className="size-3" /></TableActionButton>
                      <TableActionButton label={t("branchRequests.full")} variant="default" disabled={dispatchable.has(row.status) || !workspace.canApprove(row)} tooltip={!workspace.canApprove(row) ? t("branchRequests.cannotSelfApprove") : t("branchRequests.full")} onClick={() => void workspace.approveFull(row.id)}><CheckCircle2 className="size-3" /></TableActionButton>
                      <TableActionButton label={t("branchRequests.partial")} disabled={dispatchable.has(row.status) || !workspace.canApprove(row) || !decisionReason.trim()} tooltip={!workspace.canApprove(row) ? t("branchRequests.cannotSelfApprove") : t("branchRequests.partial")} onClick={() => void workspace.approvePartial(row, decisionReason.trim())}><Plus className="size-3" /></TableActionButton>
                      <TableActionButton label={t("branchRequests.reject")} variant="destructive" disabled={row.status === "REJECTED" || !decisionReason.trim()} onClick={() => void workspace.reject(row.id, decisionReason.trim()) }><XCircle className="size-3" /></TableActionButton>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {workspace.rows.length === 0 ? <TableEmptyRow colSpan={5} message={t("branchRequests.empty")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} />
          </>
        </SectionCard>

        {(workspace.availability.length || workspace.cost) ? (
          <SectionCard icon={Eye} title={t("branchRequests.availabilityAndCost")} description={t("branchRequests.availabilityDescription")}>
            <MetricGrid columns={3}>
              <Metric icon={CheckCircle2} label={t("branchRequests.availableLines")} value={String(workspace.availability.filter((line) => line.isAvailable).length)} />
              <Metric icon={Building2} label={t("branchRequests.totalCost")} value={workspace.cost ? formatMoney(workspace.cost.totalCost) : "-"} />
              <Metric icon={Eye} label={t("branchRequests.previewLines")} value={String(workspace.availability.length)} />
            </MetricGrid>
          </SectionCard>
        ) : null}

        <BranchCostReportSection skus={workspace.skus} branches={workspace.branches} />
      </PageContainer>
    </ProtectedRoute>
  );
}
