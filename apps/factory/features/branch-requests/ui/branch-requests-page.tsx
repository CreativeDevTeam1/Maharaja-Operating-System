"use client";

import { Building2, CheckCircle2, Eye, Plus, XCircle } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { DataTableScroll, FieldBlock, FormGrid, Metric, MetricGrid, PageContainer, PageError, PageHeader, PageLoading, SectionCard, StatusBanner, StickyActionsCell, StickyActionsHead, TableEmptyRow } from "@/components";
import { formatGrams, formatMoney, useFactoryTranslation } from "@/lib";
import { useBranchRequestsWorkspace } from "../application/use-branch-requests-workspace";

const dispatchable = new Set(["APPROVED_FULL", "APPROVED_PARTIAL"]);

export function BranchRequestsPage() {
  const { t } = useFactoryTranslation();
  const workspace = useBranchRequestsWorkspace();

  if (workspace.status === "loading") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (workspace.status === "error") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageError title={t("branchRequests.loadFailed", "Branch requests could not be loaded")} message={workspace.error} /></ProtectedRoute>;
  }

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <PageHeader
          icon={Building2}
          iconTone="primary"
          title={t("branchRequests.title", "Branch Requests")}
          description={t("branchRequests.description", "Create branch stock requests and govern approval before dispatch.")}
          actions={<Button size="sm" disabled={!workspace.canCreate} onClick={() => void workspace.create()}><Plus className="size-3.5" />{t("branchRequests.create", "Create request")}</Button>}
        />

        {workspace.actionError ? <StatusBanner tone="danger" title={t("branchRequests.actionFailed", "Branch request action failed")} description={workspace.actionError} /> : null}

        <SectionCard icon={Plus} title={t("branchRequests.createTitle", "Create Branch Request")} description={t("branchRequests.createDescription", "Submit a branch request line using active branch locations and SKUs.")}>
          <FormGrid columns={4}>
            <FieldBlock label={t("branchRequests.branch", "Branch")} required>
              <Select value={workspace.draft.branchLocationId} onValueChange={(branchLocationId) => workspace.setDraft({ branchLocationId })}>
                <SelectTrigger aria-label={t("branchRequests.branch", "Branch")}><SelectValue /></SelectTrigger>
                <SelectContent>{workspace.branches.map((branch) => <SelectItem key={branch.id} value={branch.id}>{branch.code} - {branch.nameEn}</SelectItem>)}</SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("branchRequests.externalNumber", "External number")}><Input value={workspace.draft.externalRequestNumber} onChange={(event) => workspace.setDraft({ externalRequestNumber: event.target.value })} /></FieldBlock>
            <FieldBlock label={t("branchRequests.sku", "SKU")} required>
              <Select value={workspace.draft.skuId} onValueChange={(skuId) => workspace.setDraft({ skuId })}>
                <SelectTrigger aria-label={t("branchRequests.sku", "SKU")}><SelectValue /></SelectTrigger>
                <SelectContent>{workspace.skus.map((sku) => <SelectItem key={sku.id} value={sku.id}>{sku.code} - {sku.nameEn}</SelectItem>)}</SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("branchRequests.needBy", "Need by")} required><Input type="datetime-local" value={workspace.draft.needByDate} onChange={(event) => workspace.setDraft({ needByDate: event.target.value })} /></FieldBlock>
            <FieldBlock label={t("branchRequests.quantityG", "Quantity g")} required><Input type="number" min="1" step="1" value={workspace.draft.requestedQtyG} onChange={(event) => workspace.setDraft({ requestedQtyG: event.target.value })} /></FieldBlock>
          </FormGrid>
        </SectionCard>

        <SectionCard icon={Building2} title={t("branchRequests.listTitle", "Request List")} description={t("branchRequests.listDescription", "Use availability before approving submitted branch requests.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("branchRequests.request", "Request")}</TableHead>
                  <TableHead>{t("branchRequests.branch", "Branch")}</TableHead>
                  <TableHead>{t("branchRequests.status", "Status")}</TableHead>
                  <TableHead>{t("branchRequests.lines", "Lines")}</TableHead>
                  <StickyActionsHead minWidth="18rem">{t("branchRequests.actions", "Actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {workspace.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-mono text-xs">{row.id}</TableCell>
                    <TableCell>{row.externalRequestNumber ?? row.branchLocationId}</TableCell>
                    <TableCell>{row.status}</TableCell>
                    <TableCell>
                      <div className="space-y-2">
                        {row.lines.map((line) => (
                          <div key={line.id} className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono">{line.skuId}</span>
                            <span>{formatGrams(line.requestedQtyG)}</span>
                            <Input className="h-8 w-28" type="number" min="0" value={workspace.partialQty[line.id] ?? String(line.requestedQtyG)} onChange={(event) => workspace.setPartialQty(line.id, event.target.value)} aria-label={t("branchRequests.approvedQty", "Approved quantity")} />
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <StickyActionsCell>
                      <Button size="xs" variant="outline" onClick={() => void workspace.loadAvailability(row.id)}><Eye className="size-3" />{t("branchRequests.availability", "Availability")}</Button>
                      <Button size="xs" disabled={dispatchable.has(row.status)} onClick={() => void workspace.approveFull(row.id)}><CheckCircle2 className="size-3" />{t("branchRequests.full", "Full")}</Button>
                      <Button size="xs" variant="outline" disabled={dispatchable.has(row.status)} onClick={() => void workspace.approvePartial(row)}>{t("branchRequests.partial", "Partial")}</Button>
                      <Button size="xs" variant="destructive" disabled={row.status === "REJECTED"} onClick={() => void workspace.reject(row.id, "Rejected from frontend") }><XCircle className="size-3" />{t("branchRequests.reject", "Reject")}</Button>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {workspace.rows.length === 0 ? <TableEmptyRow colSpan={5} message={t("branchRequests.empty", "No branch requests found.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        {(workspace.availability.length || workspace.cost) ? (
          <SectionCard icon={Eye} title={t("branchRequests.availabilityAndCost", "Availability & Cost")} description={t("branchRequests.availabilityDescription", "Latest availability/cost preview loaded for the selected request.")}>
            <MetricGrid columns={3}>
              <Metric icon={CheckCircle2} label={t("branchRequests.availableLines", "Available lines")} value={String(workspace.availability.filter((line) => line.isAvailable).length)} />
              <Metric icon={Building2} label={t("branchRequests.totalCost", "Total cost")} value={workspace.cost ? formatMoney(workspace.cost.totalCost) : "-"} />
              <Metric icon={Eye} label={t("branchRequests.previewLines", "Preview lines")} value={String(workspace.availability.length)} />
            </MetricGrid>
          </SectionCard>
        ) : null}
      </PageContainer>
    </ProtectedRoute>
  );
}
