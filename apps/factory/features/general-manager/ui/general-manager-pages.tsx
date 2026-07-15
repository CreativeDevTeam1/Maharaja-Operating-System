"use client";

import Link from "next/link";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  Gauge,
  GitMerge,
  PackageOpen,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Timer,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import type { PermissionCheck } from "@maharaja/auth";
import {
  Badge,
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@maharaja/ui";
import {
  DataTableScroll,
  FieldBlock,
  Metric,
  MetricGrid,
  MiniKpi,
  MiniKpiGrid,
  OutcomeList,
  OutcomeRow,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  SummaryGrid,
  SummaryItem,
  TableActionButton,
  TableEmptyRow,
  ValidationItem,
  ValidationPanel,
} from "@/components";
import { formatGrams, formatMoney, toneBadge, toneRowBg, useFactoryTranslation, type Tone } from "@/lib";
import { useGeneralManagerWorkspace } from "../application/use-general-manager-workspace";
import type {
  GmApproval,
  GmApprovalStatus,
  GmApprovalType,
  GmDiscrepancy,
  GmKpiIconKey,
  GmRisk,
} from "../domain/types";

const kpiIcon: Record<GmKpiIconKey, LucideIcon> = {
  approvals: ClipboardCheck,
  risk: ShieldAlert,
  exposure: Boxes,
  resolved: CheckCircle2,
  activeBatches: PackageOpen,
  attendance: CalendarClock,
  discrepancies: GitMerge,
  slaBreaches: Timer,
  partialFulfillments: XCircle,
  expiryAlerts: ShieldCheck,
  apBalances: Scale,
  financialPushLog: Activity,
};

const approvalStatusKey: Record<GmApprovalStatus, string> = {
  Pending: "generalManager.approvalStatus.pending",
  Approved: "generalManager.approvalStatus.approved",
  Rejected: "generalManager.approvalStatus.rejected",
  Escalated: "generalManager.approvalStatus.escalated",
};

const riskKey: Record<GmRisk, string> = {
  Critical: "generalManager.risk.critical",
  High: "generalManager.risk.high",
  Medium: "generalManager.risk.medium",
  Low: "generalManager.risk.low",
};

const typeKey: Record<GmApprovalType, string> = {
  "Kitchen Request": "generalManager.type.kitchenRequest",
  "Inventory Adjustment": "generalManager.type.inventoryAdjustment",
  "Employee Consumption": "generalManager.type.employeeConsumption",
  "Branch Distribution": "generalManager.type.branchDistribution",
  "Spoilage / Theft": "generalManager.type.spoilageTheft",
};

const approvalPermissionByType: Partial<Record<GmApprovalType, string>> = {
  "Inventory Adjustment": "adjustments.approve",
  "Employee Consumption": "employee_consumption.approve",
};

function canDecideApproval(
  row: GmApproval,
  can: (check?: PermissionCheck) => boolean,
  role: string | null | undefined,
) {
  if (role === "general_manager") {
    return true;
  }

  const permission = approvalPermissionByType[row.type];
  return permission ? can({ allOf: [permission] }) : false;
}

const departmentKey: Record<GmApproval["department"], string> = {
  Inventory: "generalManager.department.inventory",
  "Main Kitchen": "generalManager.department.mainKitchen",
  Spices: "generalManager.department.spices",
  Warehouse: "generalManager.department.warehouse",
};

const signalAreaKey: Record<string, string> = {
  Inventory: "generalManager.area.inventory",
  "Main Kitchen": "generalManager.area.mainKitchen",
  Spices: "generalManager.area.spices",
  "Finance Export": "generalManager.area.financeExport",
  Delivery: "generalManager.area.delivery",
};

const analyticsKey: Record<string, { label: string; target: string }> = {
  "Approval SLA": { label: "generalManager.analytics.approvalSla.label", target: "generalManager.analytics.approvalSla.target" },
  "Kitchen fulfillment": { label: "generalManager.analytics.kitchenFulfillment.label", target: "generalManager.analytics.kitchenFulfillment.target" },
  "Inventory exceptions": { label: "generalManager.analytics.inventoryExceptions.label", target: "generalManager.analytics.inventoryExceptions.target" },
  "Finance export health": { label: "generalManager.analytics.financeExportHealth.label", target: "generalManager.analytics.financeExportHealth.target" },
  "Delivery closure": { label: "generalManager.analytics.deliveryClosure.label", target: "generalManager.analytics.deliveryClosure.target" },
  "Governed stock impact": { label: "generalManager.analytics.governedStockImpact.label", target: "generalManager.analytics.governedStockImpact.target" },
};

const approvalTone: Record<GmApprovalStatus, Tone> = {
  Pending: "warning",
  Approved: "success",
  Rejected: "danger",
  Escalated: "danger",
};

const riskTone: Record<GmRisk, Tone> = {
  Critical: "danger",
  High: "warning",
  Medium: "info",
  Low: "default",
};

function ToneBadge({ label, tone }: { label: string; tone: Tone }) {
  return <Badge variant="outline" className={toneBadge[tone]}>{label}</Badge>;
}

function metricTone(tone: Tone) {
  return tone === "primary" ? "info" : tone;
}

function GmHeader({ title, description }: { title: string; description: string }) {
  const { t } = useFactoryTranslation();
  return (
    <PageHeader
      icon={ShieldCheck}
      iconTone="primary"
      title={title}
      description={description}
      actions={
        <>
          <Button variant="outline" size="sm" asChild><Link href="/dashboard/general-manager/operations">{t("generalManager.operations")}</Link></Button>
          <Button size="sm" asChild><Link href="/dashboard/general-manager/approvals"><ClipboardCheck className="size-3.5" />{t("generalManager.approvalQueue")}</Link></Button>
        </>
      }
    />
  );
}

function ApprovalsTable({
  rows,
  deciding,
  onApprove,
  onApprovePartial,
  onReject,
  onOpen,
  decisionReason,
}: {
  rows: GmApproval[];
  deciding?: string | null;
  onApprove?: (row: GmApproval) => void;
  onApprovePartial?: (row: GmApproval) => void;
  onReject?: (row: GmApproval) => void;
  onOpen?: (row: GmApproval) => void;
  decisionReason?: string;
}) {
  const { t } = useFactoryTranslation();
  const { can, user } = useSession();
  const hasDecisionReason = Boolean(decisionReason?.trim());
  return (
    <SectionCard
      icon={ClipboardCheck}
      title={t("generalManager.approvalQueue_2")}
      description={t("generalManager.governedRequestsThatControlStockCost")}
      contentPadding="bare"
    >
      <DataTableScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="ps-4">{t("generalManager.reference")}</TableHead>
              <TableHead>{t("generalManager.type")}</TableHead>
              <TableHead>{t("generalManager.department")}</TableHead>
              <TableHead>{t("generalManager.summary")}</TableHead>
              <TableHead>{t("generalManager.quantity")}</TableHead>
              <TableHead>{t("generalManager.impact")}</TableHead>
              <TableHead>{t("generalManager.risk")}</TableHead>
              <TableHead>{t("generalManager.status")}</TableHead>
              <StickyActionsHead minWidth="11rem">{t("generalManager.decision")}</StickyActionsHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const canDecide = canDecideApproval(row, can, user?.role);
              return (
              <TableRow
                key={row.id}
                tabIndex={onOpen ? 0 : undefined}
                className={`${toneRowBg[riskTone[row.risk]]} ${onOpen ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" : ""}`}
                onClick={onOpen ? () => onOpen(row) : undefined}
                onKeyDown={onOpen ? (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpen(row);
                  }
                } : undefined}
              >
                <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                <TableCell>{t(typeKey[row.type])}</TableCell>
                <TableCell>{t(departmentKey[row.department])}</TableCell>
                <TableCell className="min-w-64 text-xs text-muted-foreground">{row.summary}<div className="mt-1 text-[11px]">{t("generalManager.requester")}: {row.requester} / {row.age}</div></TableCell>
                <TableCell className="font-mono text-xs">{formatGrams(row.quantityGrams)}</TableCell>
                <TableCell className="font-mono text-xs">{formatMoney(row.amountImpact)}</TableCell>
                <TableCell><ToneBadge label={t(riskKey[row.risk])} tone={riskTone[row.risk]} /></TableCell>
                <TableCell><ToneBadge label={t(approvalStatusKey[row.status])} tone={approvalTone[row.status]} /></TableCell>
                <StickyActionsCell>
                  <TableActionButton label={t(`Open ${row.id}`, `فتح ${row.id}`)} tooltip={t("generalManager.openRecord")} onClick={(event) => {
                    event.stopPropagation();
                    onOpen?.(row);
                  }}><Eye className="size-3" /></TableActionButton>
                  {canDecide ? (
                    <>
                      <TableActionButton label={t(`Approve ${row.id}`, `اعتماد ${row.id}`)} tooltip={t("generalManager.approve")} variant="default" disabled={!row.approvePath || deciding === row.id} onClick={(event) => { event.stopPropagation(); onApprove?.(row); }}>
                        <CheckCircle2 className="size-3" />
                      </TableActionButton>
                      {row.partialApprovePath && onApprovePartial ? (
                        <TableActionButton label={t(`Partially approve ${row.id}`, `اعتماد جزئي ${row.id}`)} tooltip={t("Partial approval", "اعتماد جزئي")} variant="outline" disabled={deciding === row.id || !hasDecisionReason} onClick={(event) => { event.stopPropagation(); onApprovePartial(row); }}>
                          <Scale className="size-3" />
                        </TableActionButton>
                      ) : null}
                      <TableActionButton label={t(`Reject ${row.id}`, `رفض ${row.id}`)} tooltip={t("generalManager.reject")} variant="destructive" disabled={!row.rejectPath || deciding === row.id || !hasDecisionReason} onClick={(event) => { event.stopPropagation(); onReject?.(row); }}>
                        <XCircle className="size-3" />
                      </TableActionButton>
                    </>
                  ) : null}
                </StickyActionsCell>
              </TableRow>
              );
            })}
            {rows.length === 0 ? (
              <TableEmptyRow colSpan={9} message={t("generalManager.noApprovals")} />
            ) : null}
          </TableBody>
        </Table>
      </DataTableScroll>
    </SectionCard>
  );
}

export function GeneralManagerDashboardPage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager"] }}>
        <PageError title={t("generalManager.couldnTLoadGmWorkspace")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ roles: ["general_manager"] }}>
      <PageContainer spacing="loose">
        <GmHeader
          title={t("generalManager.generalManagerDashboard")}
          description={t("generalManager.crossFunctionalVisibilityAndApprovalControl")}
        />
        <StatusBanner
          tone="danger"
          title={t("generalManager.3CriticalDecisionsNeedReview")}
          description={t("generalManager.highValueSpiceRequestInventoryVariance")}
        />

        <MiniKpiGrid columns={5}>
          {data.kpis.map((item) => <MiniKpi key={item.id} icon={kpiIcon[item.iconKey]} label={item.label} value={item.value} sub={item.sub} tone={item.tone} />)}
        </MiniKpiGrid>

        <ApprovalsTable rows={data.approvals.slice(0, 5)} />
        <ValidationPanel
          icon={ShieldAlert}
          title={t("generalManager.governanceControls")}
          description={t("generalManager.gmActionsAreFinalOperationalGates")}
          actions={
            <>
              <Button className="w-full gap-1.5" asChild><Link href="/dashboard/general-manager/approvals"><ClipboardCheck className="size-3.5" />{t("generalManager.reviewApprovals")}</Link></Button>
              <Button variant="outline" className="w-full gap-1.5" asChild><Link href="/dashboard/general-manager/analytics"><BarChart3 className="size-3.5" />{t("generalManager.viewAnalytics")}</Link></Button>
            </>
          }
        >
          <ValidationItem label={t("generalManager.inventoryAndKitchenChangesStayBlocked")} ok detail={t("generalManager.pendingRecordsDoNotDeductStock")} />
          <ValidationItem label={t("generalManager.criticalItemsRequireReasonedDecision")} ok={false} detail={t("generalManager.threeCriticalRecordsNeedGmReview")} />
          <ValidationItem label={t("generalManager.financeAppRemainsOwnerOfAccounting")} ok detail={t("generalManager.factoryOsOnlyExportsOperationalTruth")} />
        </ValidationPanel>
      </PageContainer>
    </ProtectedRoute>
  );
}

function DiscrepanciesTable({
  rows,
  deciding,
  onClose,
}: {
  rows: GmDiscrepancy[];
  deciding?: string | null;
  onClose?: (row: GmDiscrepancy) => void;
}) {
  const { t } = useFactoryTranslation();
  return (
    <SectionCard
      icon={GitMerge}
      title={t("generalManager.discrepancyReview")}
      description={t("generalManager.discrepancyReviewDesc")}
      contentPadding="bare"
    >
      <DataTableScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="ps-4">{t("generalManager.reference")}</TableHead>
              <TableHead>{t("generalManager.source")}</TableHead>
              <TableHead>{t("generalManager.summary")}</TableHead>
              <TableHead>{t("generalManager.requester")}</TableHead>
              <TableHead>{t("generalManager.age")}</TableHead>
              <StickyActionsHead minWidth="9rem">{t("generalManager.decision")}</StickyActionsHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className={toneRowBg["warning"]}>
                <TableCell className="ps-4 font-mono text-xs font-semibold">{row.reference}</TableCell>
                <TableCell>
                  <ToneBadge
                    label={row.source}
                    tone={row.source === "Kitchen" ? "info" : "primary"}
                  />
                </TableCell>
                <TableCell className="min-w-64 text-xs text-muted-foreground">{row.summary}</TableCell>
                <TableCell className="text-xs">{row.submittedBy}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{row.age}</TableCell>
                <StickyActionsCell>
                  <TableActionButton label={t(`Close discrepancy ${row.id}`, `إغلاق تباين ${row.id}`)} tooltip={t("generalManager.closeDiscrepancyHint")} variant="default" disabled={deciding === row.id} onClick={() => onClose?.(row)}>
                    <CheckCircle2 className="size-3" />
                  </TableActionButton>
                </StickyActionsCell>
              </TableRow>
            ))}
            {rows.length === 0 ? (
              <TableEmptyRow
                colSpan={6}
                message={t("generalManager.noDiscrepancies")}
              />
            ) : null}
          </TableBody>
        </Table>
      </DataTableScroll>
    </SectionCard>
  );
}

export function GmApprovalsPage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [decisionNote, setDecisionNote] = React.useState("");
  const [partialFor, setPartialFor] = React.useState<string | null>(null);
  const [partialQty, setPartialQty] = React.useState<Record<string, string>>({});

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager"] }}>
        <PageError title={t("generalManager.couldnTLoadApprovalQueue")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;
  const selectedApproval = data.approvals.find((row) => row.id === searchParams.get("approval")) ?? null;
  const partialMode = Boolean(selectedApproval && partialFor === selectedApproval.id && selectedApproval.partialApprovePath);
  const decisionReason = decisionNote.trim();

  function openApproval(row: GmApproval) {
    const next = new URLSearchParams(searchParams.toString());
    next.set("approval", row.id);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }

  function openPartialApproval(row: GmApproval) {
    setPartialFor(row.id);
    setPartialQty(
      Object.fromEntries(
        (row.lines ?? []).map((line) => [
          line.lineId ?? line.skuId,
          String(Math.max(0, Math.min(line.quantityGrams, line.availableStockGrams))),
        ]),
      ),
    );
    openApproval(row);
  }

  function submitPartialApproval() {
    if (!selectedApproval?.partialApprovePath) return;
    if (!decisionReason) return;
    const approvedQtyByLineId = Object.fromEntries(
      Object.entries(partialQty).map(([lineId, value]) => [lineId, Math.max(0, Number(value) || 0)]),
    );
    void workspace
      .approvePartial(selectedApproval.partialApprovePath, selectedApproval.id, approvedQtyByLineId, decisionReason)
      .then(() => setPartialFor(null));
  }

  function handleApprove(row: GmApproval) {
    if (!row.approvePath) return;
    void workspace.approve(row.approvePath, row.id);
  }

  function handleReject(row: GmApproval) {
    if (!row.rejectPath) return;
    if (!decisionReason) return;
    void workspace.reject(row.rejectPath, row.id, decisionReason);
  }

  function handleCloseDiscrepancy(row: GmDiscrepancy) {
    void workspace.closeDiscrepancy(row.closeDiscrepancyPath, row.id);
  }

  return (
    <ProtectedRoute check={{ roles: ["general_manager"] }}>
      <PageContainer>
        <GmHeader
          title={t("generalManager.gmApprovalQueue")}
          description={t("generalManager.approveRejectOrEscalateGovernedWorkflows")}
        />
        <StatusBanner
          tone="warning"
          title={t("generalManager.decisionNotesRequired")}
          description={t("generalManager.criticalApprovalsRequireAGmReason")}
        />
        {workspace.decideError ? (
          <StatusBanner
            tone="danger"
            title={t("generalManager.actionFailed")}
            description={workspace.decideError}
          />
        ) : null}
        <ApprovalsTable
          rows={data.approvals}
          deciding={workspace.deciding}
          onApprove={handleApprove}
          onApprovePartial={openPartialApproval}
          onReject={handleReject}
          onOpen={openApproval}
          decisionReason={decisionReason}
        />
        {selectedApproval ? (
          <SectionCard
            icon={Eye}
            title={selectedApproval.summary}
            description={t("generalManager.inlineDecisionContext")}
            headerActions={
              <Button variant="outline" size="sm" onClick={() => router.back()}>
                {t("generalManager.backToApprovalQueue")}
              </Button>
            }
          >
            <SummaryGrid columns={4}>
              <SummaryItem label={t("generalManager.reference")} value={selectedApproval.id} />
              <SummaryItem label={t("generalManager.type")} value={t(typeKey[selectedApproval.type])} />
              <SummaryItem label={t("generalManager.requester")} value={selectedApproval.requester} />
              <SummaryItem label={t("generalManager.department")} value={t(departmentKey[selectedApproval.department])} />
              <SummaryItem label={t("generalManager.sourceLocation")} value={selectedApproval.sourceLocationId ?? t("generalManager.notAvailable")} />
              <SummaryItem label={t("generalManager.slaAge")} value={selectedApproval.age} tone={selectedApproval.risk === "Critical" || selectedApproval.risk === "High" ? "warning" : "info"} />
              <SummaryItem label={t("generalManager.costImpact")} value={formatMoney(selectedApproval.amountImpact)} />
              <SummaryItem label={t("generalManager.evidence")} value={selectedApproval.evidenceStatus ?? t("generalManager.notAvailable")} tone={selectedApproval.evidenceStatus === "Not provided" ? "warning" : "info"} />
              <SummaryItem label={t("generalManager.notes")} value={selectedApproval.notes ?? t("generalManager.noNotes")} />
              <SummaryItem label={t("generalManager.risk")} value={t(riskKey[selectedApproval.risk])} tone={selectedApproval.risk === "Critical" || selectedApproval.risk === "High" ? "warning" : "info"} />
              <SummaryItem label={t("generalManager.status")} value={t(approvalStatusKey[selectedApproval.status])} tone={selectedApproval.status === "Approved" ? "success" : selectedApproval.status === "Pending" ? "warning" : "info"} />
            </SummaryGrid>
            <div className="mt-4">
              <DataTableScroll>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="ps-4">{t("generalManager.sku")}</TableHead>
                      <TableHead className="text-end">{t("generalManager.requestedQuantity")}</TableHead>
                      <TableHead className="text-end">{t("generalManager.availableStock")}</TableHead>
                      <TableHead>{t("Earliest expiry", "أقرب انتهاء صلاحية")}</TableHead>
                      <TableHead>{t("generalManager.stockCheck")}</TableHead>
                      {partialMode ? <TableHead className="text-end">{t("Approved quantity (g)", "الكمية المعتمدة (جم)")}</TableHead> : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(selectedApproval.lines ?? []).map((line) => {
                      const sufficient = line.availableStockGrams >= line.quantityGrams;
                      const lineKey = line.lineId ?? line.skuId;
                      return (
                        <TableRow key={lineKey}>
                          <TableCell className="ps-4 font-mono text-xs">{line.skuCode}</TableCell>
                          <TableCell className="text-end font-mono text-xs">{formatGrams(line.quantityGrams)}</TableCell>
                          <TableCell className="text-end font-mono text-xs">{formatGrams(line.availableStockGrams)}</TableCell>
                          <TableCell className="font-mono text-xs">{line.earliestExpiry ?? t("generalManager.notAvailable")}</TableCell>
                          <TableCell><ToneBadge label={sufficient ? t("generalManager.available") : t("generalManager.deficient")} tone={sufficient ? "success" : "danger"} /></TableCell>
                          {partialMode ? (
                            <TableCell className="text-end">
                              <Input
                                type="number"
                                min="0"
                                step="1"
                                dir="ltr"
                                aria-label={t(`Approved quantity for ${line.skuCode}`, `الكمية المعتمدة لـ ${line.skuCode}`)}
                                className="ms-auto h-8 w-32 font-mono"
                                value={partialQty[lineKey] ?? ""}
                                onChange={(event) => setPartialQty((current) => ({ ...current, [lineKey]: event.target.value }))}
                              />
                            </TableCell>
                          ) : null}
                        </TableRow>
                      );
                    })}
                    {(selectedApproval.lines?.length ?? 0) === 0 ? (
                      <TableEmptyRow colSpan={partialMode ? 6 : 5} message={t("generalManager.noLineDetail")} />
                    ) : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </div>
            {partialMode ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  disabled={workspace.deciding === selectedApproval.id}
                  onClick={submitPartialApproval}
                >
                  <Scale className="size-3.5" />
                  {t("Confirm partial approval", "تأكيد الاعتماد الجزئي")}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPartialFor(null)}>
                  {t("Cancel partial decision", "إلغاء القرار الجزئي")}
                </Button>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "Approved quantities default to the available Main Inventory stock per line. Record the reason in the GM decision note below.",
                    "الكميات المعتمدة تفترض المخزون المتاح لكل بند. سجّل السبب في ملاحظة قرار المدير العام أدناه.",
                  )}
                </p>
              </div>
            ) : null}
          </SectionCard>
        ) : null}
        <DiscrepanciesTable
          rows={data.discrepancies}
          deciding={workspace.deciding}
          onClose={handleCloseDiscrepancy}
        />
        <OutcomeList
          icon={Scale}
          title={t("generalManager.decisionPanel")}
          description={t("generalManager.previewOfTheDecisionRulesShown")}
        >
          <OutcomeRow icon={ClipboardCheck} label={t("generalManager.workflowEffect")} value={t("generalManager.approvalReleasesTheRecordToInventory")} />
          <OutcomeRow icon={AlertTriangle} label={t("generalManager.riskEffect")} value={t("generalManager.rejectionKeepsStockUnchangedAndRecords")} />
          <FieldBlock label={t("generalManager.gmDecisionNote")} required><Textarea className="min-h-24" value={decisionNote} onChange={(event) => setDecisionNote(event.target.value)} placeholder={t("generalManager.reasonConditionOrEscalationNote")} /></FieldBlock>
        </OutcomeList>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function GmOperationsPage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager"] }}>
        <PageError title={t("generalManager.couldnTLoadOperations")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ roles: ["general_manager"] }}>
      <PageContainer>
        <GmHeader
          title={t("generalManager.operationsMonitoring")}
          description={t("generalManager.gmVisibilityAcrossInventoryManagerAnd")}
        />
        <SectionCard
          icon={Activity}
          title={t("generalManager.operationalSignals")}
          description={t("generalManager.actionableSignalsFromInventoryKitchensDelivery")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("generalManager.signal")}</TableHead>
                  <TableHead>{t("generalManager.area")}</TableHead>
                  <TableHead>{t("generalManager.title")}</TableHead>
                  <TableHead>{t("generalManager.owner")}</TableHead>
                  <TableHead>{t("generalManager.status")}</TableHead>
                  <StickyActionsHead minWidth="8rem">{t("generalManager.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.signals.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[row.tone]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{t(signalAreaKey[row.area] ?? row.area)}</TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell><ToneBadge label={row.status} tone={row.tone} /></TableCell>
                    <StickyActionsCell>
                      <TableActionButton label={t(`Open ${row.id}`, `فتح ${row.id}`)} tooltip={t("generalManager.openSignal")} asChild>
                        <Link href={row.linkedRoute}><ExternalLink className="size-3" /></Link>
                      </TableActionButton>
                    </StickyActionsCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function GmAnalyticsPage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager"] }}>
        <PageLoading variant="detail" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager"] }}>
        <PageError title={t("generalManager.couldnTLoadAnalytics")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ roles: ["general_manager"] }}>
      <PageContainer>
        <GmHeader
          title={t("generalManager.gmAnalytics")}
          description={t("generalManager.readOnlyPerformanceIndicatorsForApproval")}
        />
        <SectionCard
          icon={BarChart3}
          title={t("generalManager.executiveMetrics")}
          description={t("generalManager.highLevelSignalsForDailyOperating")}
        >
          <MetricGrid columns={3}>
            {data.analytics.map((item) => {
              const copy = analyticsKey[item.label];
              const label = copy ? `${t(copy.label)} - ${t(copy.target)}` : `${item.label} - ${item.target}`;
              return <Metric key={item.label} icon={Gauge} label={label} value={item.value} tone={metricTone(item.tone)} />;
            })}
          </MetricGrid>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function GmGovernancePage() {
  const { t } = useFactoryTranslation();
  return (
    <ProtectedRoute check={{ allOf: ["roles.manage"] }}>
      <PageContainer>
        <GmHeader
          title={t("generalManager.governanceRules")}
          description={t("generalManager.permissionBasedVisibilityApprovalLogicAnd")}
        />
        <SectionCard
          icon={ShieldAlert}
          title={t("generalManager.permissionAndWorkflowBoundaries")}
          description={t("generalManager.generalManagerControlsFactoryGovernanceBut")}
        >
          <SummaryGrid columns={3}>
            <SummaryItem label={t("generalManager.canApprove")} value={t("generalManager.kitchenAdjustmentConsumptionBranchDistribution")} tone="success" />
            <SummaryItem label={t("generalManager.canMonitor")} value={t("generalManager.inventoryManagerAndKitchenManagerWorkflows")} tone="info" />
            <SummaryItem label={t("generalManager.cannotDo")} value={t("generalManager.markInvoicesPaidOrReconcileAccounting")} tone="warning" />
            <SummaryItem label={t("generalManager.sharedSections")} value={t("generalManager.dashboardAlertsNotificationsExportStatus")} tone="info" />
            <SummaryItem label={t("generalManager.restrictedSections")} value={t("generalManager.accountingActionsInFinanceApp")} tone="warning" />
            <SummaryItem label={t("generalManager.auditBehavior")} value={t("generalManager.everyDecisionCreatesAnAuditTrail")} tone="success" />
          </SummaryGrid>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
