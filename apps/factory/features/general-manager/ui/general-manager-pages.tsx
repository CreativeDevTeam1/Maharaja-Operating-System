"use client";

import Link from "next/link";
import * as React from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  Gauge,
  GitMerge,
  Scale,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import type { PermissionCheck } from "@maharaja/auth";
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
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
};

const kpiLabelKey: Record<GmKpiIconKey, string> = {
  approvals: "generalManager.kpi.approvals",
  risk: "generalManager.kpi.risk",
  exposure: "generalManager.kpi.exposure",
  resolved: "generalManager.kpi.resolved",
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
  onReject,
}: {
  rows: GmApproval[];
  deciding?: string | null;
  onApprove?: (row: GmApproval) => void;
  onReject?: (row: GmApproval) => void;
}) {
  const { t } = useFactoryTranslation();
  const { can, user } = useSession();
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
              <TableRow key={row.id} className={toneRowBg[riskTone[row.risk]]}>
                <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                <TableCell>{t(typeKey[row.type])}</TableCell>
                <TableCell>{t(departmentKey[row.department])}</TableCell>
                <TableCell className="min-w-64 text-xs text-muted-foreground">{row.summary}<div className="mt-1 text-[11px]">{t("generalManager.requester")}: {row.requester} / {row.age}</div></TableCell>
                <TableCell className="font-mono text-xs">{formatGrams(row.quantityGrams)}</TableCell>
                <TableCell className="font-mono text-xs">{formatMoney(row.amountImpact)}</TableCell>
                <TableCell><ToneBadge label={t(riskKey[row.risk])} tone={riskTone[row.risk]} /></TableCell>
                <TableCell><ToneBadge label={t(approvalStatusKey[row.status])} tone={approvalTone[row.status]} /></TableCell>
                <StickyActionsCell>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon-xs" variant="outline" aria-label={t(`Open ${row.id}`, `فتح ${row.id}`)}><Eye className="size-3" /></Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("generalManager.openRecord")}</TooltipContent>
                  </Tooltip>
                  {canDecide ? (
                    <>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="icon-xs"
                            aria-label={t(`Approve ${row.id}`, `اعتماد ${row.id}`)}
                            disabled={!row.approvePath || deciding === row.id}
                            onClick={() => onApprove?.(row)}
                          >
                            <CheckCircle2 className="size-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("generalManager.approve")}</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="icon-xs"
                            variant="destructive"
                            aria-label={t(`Reject ${row.id}`, `رفض ${row.id}`)}
                            disabled={!row.rejectPath || deciding === row.id}
                            onClick={() => onReject?.(row)}
                          >
                            <XCircle className="size-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("generalManager.reject")}</TooltipContent>
                      </Tooltip>
                    </>
                  ) : null}
                </StickyActionsCell>
              </TableRow>
              );
            })}
            {rows.length === 0 ? (
              <TableEmptyRow colSpan={9} message={t("generalManager.noApprovals", "No approvals found.")} />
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

        <MiniKpiGrid>
          {data.kpis.map((item) => <MiniKpi key={item.id} icon={kpiIcon[item.iconKey]} label={t(kpiLabelKey[item.iconKey])} value={item.value} sub={item.sub} tone={item.tone} />)}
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
      title={t("generalManager.discrepancyReview", "Discrepancy Review")}
      description={t(
        "generalManager.discrepancyReviewDesc",
        "Kitchen and branch deliveries where the received quantity did not match the approved amount. Closing accepts the actual quantity as final."
      )}
      contentPadding="bare"
    >
      <DataTableScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="ps-4">{t("generalManager.reference", "Reference")}</TableHead>
              <TableHead>{t("generalManager.source", "Source")}</TableHead>
              <TableHead>{t("generalManager.summary", "Summary")}</TableHead>
              <TableHead>{t("generalManager.requester", "Submitted by")}</TableHead>
              <TableHead>{t("generalManager.age", "Age")}</TableHead>
              <StickyActionsHead minWidth="9rem">{t("generalManager.decision", "Decision")}</StickyActionsHead>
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
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        size="sm"
                        disabled={deciding === row.id}
                        onClick={() => onClose?.(row)}
                        aria-label={t(`Close discrepancy ${row.id}`, `إغلاق تباين ${row.id}`)}
                      >
                        <CheckCircle2 className="size-3.5" />
                        {t("generalManager.closeDiscrepancy", "Close")}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {t("generalManager.closeDiscrepancyHint", "Accept actual quantity and close the discrepancy")}
                    </TooltipContent>
                  </Tooltip>
                </StickyActionsCell>
              </TableRow>
            ))}
            {rows.length === 0 ? (
              <TableEmptyRow
                colSpan={6}
                message={t("generalManager.noDiscrepancies", "No delivery discrepancies pending review.")}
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
  const [decisionNote, setDecisionNote] = React.useState("");

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ anyOf: ["adjustments.approve", "employee_consumption.approve"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ anyOf: ["adjustments.approve", "employee_consumption.approve"] }}>
        <PageError title={t("generalManager.couldnTLoadApprovalQueue")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  function handleApprove(row: GmApproval) {
    if (!row.approvePath) return;
    void workspace.approve(row.approvePath, row.id);
  }

  function handleReject(row: GmApproval) {
    if (!row.rejectPath) return;
    const reason = decisionNote.trim() || "Rejected by General Manager from approval queue";
    void workspace.reject(row.rejectPath, row.id, reason);
  }

  function handleCloseDiscrepancy(row: GmDiscrepancy) {
    void workspace.closeDiscrepancy(row.closeDiscrepancyPath, row.id);
  }

  return (
    <ProtectedRoute check={{ anyOf: ["adjustments.approve", "employee_consumption.approve"] }}>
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
            title={t("generalManager.actionFailed", "Action failed")}
            description={workspace.decideError}
          />
        ) : null}
        <ApprovalsTable
          rows={data.approvals}
          deciding={workspace.deciding}
          onApprove={handleApprove}
          onReject={handleReject}
        />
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
          <FieldBlock label={t("generalManager.gmDecisionNote")}><Textarea className="min-h-24" value={decisionNote} onChange={(event) => setDecisionNote(event.target.value)} placeholder={t("generalManager.reasonConditionOrEscalationNote")} /></FieldBlock>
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
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button size="icon-xs" variant="outline" asChild aria-label={t(`Open ${row.id}`, `فتح ${row.id}`)}><Link href={row.linkedRoute}><ExternalLink className="size-3" /></Link></Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("generalManager.openSignal")}</TooltipContent>
                      </Tooltip>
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
