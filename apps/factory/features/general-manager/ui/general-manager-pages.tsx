"use client";

import Link from "next/link";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  GitMerge,
  PackageOpen,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Timer,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@maharaja/ui/lib/utils";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import type { PermissionCheck } from "@maharaja/auth";
import {
  Badge,
  Button,
  Checkbox,
  DetailsDialogGrid,
  DetailsDialogItem,
  DetailsDialogSection,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  ViewDetailsDialog,
  notify,
} from "@maharaja/ui";
import {
  ConfirmDialog,
  DataTableScroll,
  FieldBlock,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableActionCell,
  TableActionHead,
  SummaryGrid,
  SummaryItem,
  TableActionButton,
  TableEmptyRow,
  TablePagination,
  type TablePaginationProps,
} from "@/components";
import { backendValueLabel, formatDuration, formatGrams, formatMoney, roleLabel, shortId, toneBadge, toneRowBg, useFactoryTranslation, type Tone } from "@/lib";
import type { KitchenDiscrepancyDisposition } from "@maharaja/api/factory";
import { useGeneralManagerWorkspace } from "../application/use-general-manager-workspace";
import type {
  GmApproval,
  GmApprovalStatus,
  GmApprovalType,
  GmDiscrepancy,
  GmKpiIconKey,
  GmOperationalSignal,
  GmRisk,
} from "../domain/types";
import { ExecutiveMetricsDashboard } from "./executive-metrics-dashboard";
import { OperationalPerformanceTrendCard } from "./operational-performance-trend-card";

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
  "Branch Distribution": "generalManager.type.branchDistribution",
  "Spoilage / Theft": "generalManager.type.spoilageTheft",
  "Goods Receipt Edit": "Late invoice edit",
};

const kpiCardHref: Record<string, string> = {
  "pending-approvals": "/dashboard/general-manager/approvals",
  "sla-breaches": "/dashboard/general-manager/approvals",
  discrepancies: "#discrepancies-table",
  "expiry-alerts": "/dashboard/inventory/alerts-monitoring",
  "financial-push-log": "/dashboard/inventory/documents-finance-status",
};

const approvalPermissionByType: Partial<Record<GmApprovalType, string>> = {
  "Inventory Adjustment": "adjustments.approve",
  "Kitchen Request": "kitchen_requests.approve",
  "Branch Distribution": "branch_requests.approve",
  "Goods Receipt Edit": "goods_receipts.late_edits.approve",
};

function canDecideApproval(
  row: GmApproval,
  can: (check?: PermissionCheck) => boolean,
) {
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

const signalStatusKey: Record<GmOperationalSignal["status"], string> = {
  actionRequired: "generalManager.signal.status.actionRequired",
  reviewFefo: "generalManager.signal.status.reviewFefo",
  waitingReceiverNote: "generalManager.signal.status.waitingReceiverNote",
  technicalRetry: "generalManager.signal.status.technicalRetry",
  escalate: "generalManager.signal.status.escalate",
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

function GmHeader({
  title,
  description,
  showActions = true,
}: {
  title: string;
  description: string;
  showActions?: boolean;
}) {
  const { t } = useFactoryTranslation();
  return (
    <PageHeader
      icon={ShieldCheck}
      iconTone="primary"
      title={title}
      description={description}
      actions={showActions ? (
        <Button size="sm" asChild>
          <Link href="/dashboard/general-manager/approvals"><ClipboardCheck className="size-3.5" />{t("generalManager.approvalQueue")}</Link>
        </Button>
      ) : undefined}
    />
  );
}
export function ApprovalsTable({
  rows,
  deciding,
  onApprove,
  onApprovePartial,
  onReject,
  pagination,
  openRowId,
  onOpenRowChange,
}: {
  rows: GmApproval[];
  deciding?: string | null;
  onApprove?: (row: GmApproval) => void;
  onApprovePartial?: (row: GmApproval) => void;
  onReject?: (row: GmApproval) => void;
  /** Omit for the compact dashboard-widget usage; pass it on the dedicated queue page. */
  pagination?: Omit<TablePaginationProps, "className">;
  openRowId?: string | null;
  onOpenRowChange?: (rowId: string | null) => void;
}) {
  const { t, dir } = useFactoryTranslation();
  const { can } = useSession();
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
              <TableActionHead actionCount={4}>{t("generalManager.decision")}</TableActionHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const canDecide = canDecideApproval(row, can);
              const summary = row.reasonKey
                ? t("workQueue.titleWithReason", { reference: row.reference ?? row.id, reason: t(row.reasonKey) })
                : row.summary ?? row.reference ?? row.id;
              const age = row.age ?? formatDuration(row.ageMinutes ?? 0, t);
              return (
              <TableRow key={row.id} className={toneRowBg[riskTone[row.risk]]}>
                <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id)}</TableCell>
                <TableCell>{t(typeKey[row.type])}</TableCell>
                <TableCell>{t(departmentKey[row.department])}</TableCell>
                <TableCell className="min-w-64 text-xs text-muted-foreground">{summary}<div className="mt-1 text-[11px]">{t("generalManager.requester")}: {row.requester} / {age}</div></TableCell>
                <TableCell className="font-mono text-xs">{formatGrams(row.quantityGrams)}</TableCell>
                <TableCell className="font-mono text-xs">{formatMoney(row.amountImpact)}</TableCell>
                <TableCell><ToneBadge label={t(riskKey[row.risk])} tone={riskTone[row.risk]} /></TableCell>
                <TableCell><ToneBadge label={t(approvalStatusKey[row.status])} tone={approvalTone[row.status]} /></TableCell>
                <TableActionCell actionCount={4}>
                  <ViewDetailsDialog
                    trigger={<TableActionButton label={t(`View ${row.id}`, `عرض ${row.id}`)} tooltip={t("generalManager.openRecord")}><Eye className="size-3" /></TableActionButton>}
                    open={openRowId === undefined ? undefined : openRowId === row.id}
                    onOpenChange={(open) => onOpenRowChange?.(open ? row.id : null)}
                    title={t("Record details", "تفاصيل السجل")}
                    description={shortId(row.id)}
                    closeLabel={t("Close details", "إغلاق التفاصيل")}
                    dir={dir}
                  >
                    <DetailsDialogGrid>
                      <DetailsDialogItem label={t("generalManager.reference")} value={shortId(row.id)} />
                      <DetailsDialogItem label={t("generalManager.type")} value={t(typeKey[row.type])} />
                      <DetailsDialogItem label={t("generalManager.requester")} value={row.requester} />
                      <DetailsDialogItem label={t("generalManager.department")} value={t(departmentKey[row.department])} />
                      <DetailsDialogItem label={t("generalManager.quantity")} value={formatGrams(row.quantityGrams)} />
                      <DetailsDialogItem label={t("generalManager.impact")} value={formatMoney(row.amountImpact)} />
                      <DetailsDialogItem label={t("generalManager.risk")} value={t(riskKey[row.risk])} />
                      <DetailsDialogItem label={t("generalManager.status")} value={t(approvalStatusKey[row.status])} />
                      <DetailsDialogItem label={t("generalManager.slaAge")} value={age} />
                      <DetailsDialogItem label={t("generalManager.sourceLocation")} value={row.sourceLocationId ?? t("generalManager.notAvailable")} />
                      <DetailsDialogItem wide label={t("generalManager.summary")} value={summary} />
                      <DetailsDialogItem wide label={t("generalManager.evidence")} value={row.evidenceStatus ?? t("generalManager.notAvailable")} />
                      <DetailsDialogItem wide label={t("generalManager.notes")} value={row.notes ?? t("generalManager.noNotes")} />
                    </DetailsDialogGrid>
                    {row.lines?.length ? (
                      <DetailsDialogSection title={t("Line details", "تفاصيل البنود")} icon={Boxes}>
                        <Table layout="content" containerClassName="rounded-xl border border-border [scrollbar-gutter:auto]" className="[&_td:not(:last-child)]:border-e [&_th:not(:last-child)]:border-e">
                          <TableHeader className="static">
                            <TableRow>
                              <TableHead className="w-12 text-center bg-muted/50 text-xs text-muted-foreground">#</TableHead>
                              <TableHead className="w-full bg-muted/50 text-xs text-muted-foreground">{t("Item", "الصنف")}</TableHead>
                              <TableHead className="min-w-28 bg-muted/50 text-xs text-muted-foreground">{t("Requested", "المطلوب")}</TableHead>
                              <TableHead className="min-w-28 bg-muted/50 text-xs text-muted-foreground">{t("Available", "المتاح")}</TableHead>
                              <TableHead className="min-w-24 bg-muted/50 text-xs text-muted-foreground">{t("generalManager.status")}</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {row.lines.map((line, index) => {
                              const sufficient = line.availableStockGrams >= line.quantityGrams;
                              return (
                                <TableRow key={line.lineId ?? line.skuId}>
                                  <TableCell className="text-center text-xs text-muted-foreground">{index + 1}</TableCell>
                                  <TableCell className="font-medium">
                                    {line.skuName ?? line.skuCode}
                                    {line.skuName ? <span dir="ltr" className="ms-2 font-mono text-[11px] text-muted-foreground">{line.skuCode}</span> : null}
                                  </TableCell>
                                  <TableCell dir="ltr" className="text-end font-mono">{formatGrams(line.quantityGrams)}</TableCell>
                                  <TableCell dir="ltr" className={cn("text-end font-mono", !sufficient && "font-semibold text-danger")}>{formatGrams(line.availableStockGrams)}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className={cn("shrink-0", toneBadge[sufficient ? "success" : "danger"])}>
                                      {sufficient ? t("generalManager.available") : t("generalManager.deficient")}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </DetailsDialogSection>
                    ) : null}
                  </ViewDetailsDialog>
                  <TableActionButton
                    label={t(`Approve ${row.id}`, `اعتماد ${row.id}`)}
                    tooltip={t("generalManager.approve")}
                    variant="default"
                    disabled={!canDecide || !row.approvePath || deciding === row.id}
                    onClick={(event) => { event.stopPropagation(); onApprove?.(row); }}
                  >
                    <CheckCircle2 className="size-3" />
                  </TableActionButton>
                  <TableActionButton
                    label={t(`Partially approve ${row.id}`, `اعتماد جزئي ${row.id}`)}
                    tooltip={t("Partial approval", "اعتماد جزئي")}
                    disabled={!canDecide || !row.partialApprovePath || !onApprovePartial || deciding === row.id}
                    onClick={(event) => { event.stopPropagation(); onApprovePartial?.(row); }}
                  >
                    <Scale className="size-3" />
                  </TableActionButton>
                  <TableActionButton
                    label={t(`Reject ${row.id}`, `رفض ${row.id}`)}
                    tooltip={t("generalManager.reject")}
                    variant="destructive"
                    disabled={!canDecide || !row.rejectPath || deciding === row.id}
                    onClick={(event) => { event.stopPropagation(); onReject?.(row); }}
                  >
                    <XCircle className="size-3" />
                  </TableActionButton>
                </TableActionCell>
              </TableRow>
              );
            })}
            {rows.length === 0 ? (
              <TableEmptyRow colSpan={9} message={t("generalManager.noApprovals")} />
            ) : null}
          </TableBody>
        </Table>
      </DataTableScroll>
      {pagination ? (
        <TablePagination {...pagination} onPageSizeChange={pagination.onPageSizeChange} />
      ) : null}
    </SectionCard>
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
  const { can } = useSession();
  // Kitchen and branch discrepancies are closed by the same action but gated by different
  // backend permissions — a GM without one may still hold the other.
  const canCloseRow = (row: GmDiscrepancy) =>
    can({ allOf: [row.source === "Kitchen" ? "kitchen_requests.discrepancies.manage" : "branch_requests.discrepancies.manage"] });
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
              <TableActionHead actionCount={1}>{t("generalManager.decision")}</TableActionHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const summary = row.summaryKey ? t(row.summaryKey) : row.summary ?? row.reference;
              const age = row.age ?? formatDuration(row.ageMinutes ?? 0, t);
              return (
              <TableRow key={row.id} className={toneRowBg["warning"]}>
                <TableCell className="ps-4 font-mono text-xs font-semibold">{row.reference}</TableCell>
                <TableCell>
                  <ToneBadge
                    label={row.source}
                    tone={row.source === "Kitchen" ? "info" : "primary"}
                  />
                </TableCell>
                <TableCell className="min-w-64 text-xs text-muted-foreground">{summary}</TableCell>
                <TableCell className="text-xs">{row.submittedBy}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{age}</TableCell>
                <TableActionCell actionCount={1}>
                  {canCloseRow(row) ? (
                    <TableActionButton label={t(`Close discrepancy ${row.id}`, `إغلاق تباين ${row.id}`)} tooltip={t("generalManager.closeDiscrepancyHint")} variant="default" loading={deciding === row.id} onClick={() => onClose?.(row)}>
                      <CheckCircle2 className="size-3" />
                    </TableActionButton>
                  ) : null}
                </TableActionCell>
              </TableRow>
              );
            })}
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

export function GeneralManagerDashboardPage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [partialFor, setPartialFor] = React.useState<string | null>(null);
  const [partialQty, setPartialQty] = React.useState<Record<string, string>>({});
  const [reasonPrompt, setReasonPrompt] = React.useState<{ kind: "partial" | "reject"; approval: GmApproval } | null>(null);
  const [decisionReason, setDecisionReason] = React.useState("");
  const [closePrompt, setClosePrompt] = React.useState<GmDiscrepancy | null>(null);
  const [resolutionNote, setResolutionNote] = React.useState("");
  const [disposition, setDisposition] = React.useState<KitchenDiscrepancyDisposition | "">("");
  const [createFollowUpRequest, setCreateFollowUpRequest] = React.useState(false);

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ anyOf: ["approvals.view", "admin.dashboard.view"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ anyOf: ["approvals.view", "admin.dashboard.view"] }}>
        <PageError title={t("generalManager.couldnTLoadGmWorkspace")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;
  const selectedApproval = data.approvals.find((row) => row.id === searchParams.get("approval")) ?? null;
  const partialMode = Boolean(selectedApproval && partialFor === selectedApproval.id && selectedApproval.partialApprovePath);

  function openApproval(row: GmApproval) {
    const next = new URLSearchParams(searchParams.toString());
    next.set("approval", row.id);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }

  function closeApproval() {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("approval");
    const href = next.size > 0 ? `${pathname}?${next.toString()}` : pathname;
    router.push(`${href}#approval-workspace`, { scroll: false });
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
    setDecisionReason("");
    setReasonPrompt({ kind: "partial", approval: selectedApproval });
  }

  /**
   * Confirms the decision to the reviewer. A failed decision is already
   * surfaced by the `decideError` banner, so only the success path notifies.
   */
  function notifyDecision(messageKey: string, approval: GmApproval) {
    notify.success(t(messageKey, { id: approval.id }), {
      description: approval.summary ?? approval.reference ?? undefined,
    });
  }

  async function handleApprove(row: GmApproval) {
    if (!row.approvePath) return;
    const result = await workspace.approve(row.approvePath, row.id);
    if (result.ok) notifyDecision("generalManager.approvedNotification", row);
  }

  function handleReject(row: GmApproval) {
    if (!row.rejectPath) return;
    setDecisionReason("");
    setReasonPrompt({ kind: "reject", approval: row });
  }

  async function confirmReasonedDecision() {
    const reason = decisionReason.trim();
    if (!reasonPrompt || !reason) {
      throw new Error(t("A reason is required.", "السبب مطلوب."));
    }

    if (reasonPrompt.kind === "reject") {
      if (!reasonPrompt.approval.rejectPath) return;
      const rejected = await workspace.reject(reasonPrompt.approval.rejectPath, reasonPrompt.approval.id, reason);
      // Rethrow so the dialog stays open with the typed reason intact.
      if (!rejected.ok) throw new Error(rejected.error);
      notifyDecision("generalManager.rejectedNotification", reasonPrompt.approval);
      return;
    }

    if (!reasonPrompt.approval.partialApprovePath) return;
    const approvedQtyByLineId = Object.fromEntries(
      Object.entries(partialQty).map(([lineId, value]) => [lineId, Math.max(0, Number(value) || 0)]),
    );
    const partiallyApproved = await workspace.approvePartial(
      reasonPrompt.approval.partialApprovePath,
      reasonPrompt.approval.id,
      approvedQtyByLineId,
      reason,
    );
    if (!partiallyApproved.ok) throw new Error(partiallyApproved.error);
    notifyDecision("generalManager.partiallyApprovedNotification", reasonPrompt.approval);
    setPartialFor(null);
  }

  function openCloseDiscrepancy(row: GmDiscrepancy) {
    setResolutionNote("");
    setDisposition("");
    setCreateFollowUpRequest(false);
    setClosePrompt(row);
  }

  async function confirmCloseDiscrepancy() {
    const note = resolutionNote.trim();
    if (!closePrompt || !note) {
      throw new Error(t("A resolution note is required.", "ملاحظة الحل مطلوبة."));
    }
    // Branch discrepancies carry no stock write-off/credit or backorder logic today, so
    // disposition and the follow-up request are Kitchen-only — required/offered there,
    // ignored (and never asked for) otherwise.
    if (closePrompt.source === "Kitchen" && !disposition) {
      throw new Error(t("Choose what happened to the missing stock.", "اختر ما حدث للكمية الناقصة."));
    }
    await workspace.closeDiscrepancy(
      closePrompt.closeDiscrepancyPath,
      closePrompt.id,
      note,
      closePrompt.source === "Kitchen" ? (disposition as KitchenDiscrepancyDisposition) : undefined,
      closePrompt.source === "Kitchen" ? createFollowUpRequest : undefined,
    );
    setClosePrompt(null);
  }

  return (
    <ProtectedRoute check={{ anyOf: ["approvals.view", "admin.dashboard.view"] }}>
      <PageContainer spacing="loose">
        <PageHeader
          icon={ShieldCheck}
          iconTone="primary"
          title={t("dashboard.title")}
          description={t("generalManager.crossFunctionalVisibilityAndApprovalControl")}
        />
        <MiniKpiGrid data-testid="dashboard-kpi-section">
          {[...data.kpis]
            .sort((left, right) => {
              const priority = ["pending-approvals", "sla-breaches", "discrepancies", "expiry-alerts", "financial-push-log"];
              const leftPriority = priority.indexOf(left.id);
              const rightPriority = priority.indexOf(right.id);
              if (leftPriority === -1 && rightPriority === -1) return 0;
              if (leftPriority === -1) return 1;
              if (rightPriority === -1) return -1;
              return leftPriority - rightPriority;
            })
            .slice(0, 4)
            .map((item) => {
              const label = item.labelKey ? t(item.labelKey) : item.label ?? "";
              return (
                <MiniKpi
                  key={item.id}
                  icon={kpiIcon[item.iconKey]}
                  label={label}
                  value={item.value}
                  sub={item.subKey ? t(item.subKey, item.subParams) : item.sub ?? ""}
                  tone={item.tone}
                  // The whole card is already the click target (KpiCard stretches this
                  // link to fill it) — a second visible "View" label was redundant, so
                  // only its accessible name remains.
                  action={kpiCardHref[item.id] ? (
                    <Link href={kpiCardHref[item.id]} aria-label={t(`View ${label}`, `عرض ${label}`)} />
                  ) : undefined}
                />
              );
            })}
        </MiniKpiGrid>

        <section aria-label={t("executiveMetrics.operationalTrend")} data-testid="dashboard-primary-analytics">
          <OperationalPerformanceTrendCard analytics={data.analytics} />
        </section>

        <StatusBanner
          notificationId="general-manager-approval-queue-status"
          tone={data.approvals.length > 0 ? (data.approvals.some((row) => row.risk === "Critical") ? "danger" : "warning") : "success"}
          title={`${t("generalManager.approvalQueue_2")}: ${data.approvals.length}`}
          description={data.approvals.length > 0 ? t("generalManager.governedRequestsThatControlStockCost") : t("generalManager.noApprovals")}
          actions={data.approvals.length > 0 ? (
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/general-manager/approvals">{t("generalManager.reviewApprovals")}</Link>
            </Button>
          ) : undefined}
        />
        {workspace.decideError ? (
          <StatusBanner
            tone="danger"
            title={t("generalManager.actionFailed")}
            description={workspace.decideError}
          />
        ) : null}

        <section id="approval-workspace" className="scroll-mt-20 space-y-4 sm:space-y-5">
          <ApprovalsTable
            rows={data.approvals}
            deciding={workspace.deciding}
            onApprove={handleApprove}
            onApprovePartial={openPartialApproval}
            onReject={handleReject}
          />

          {partialMode && selectedApproval ? (
          <SectionCard
            icon={Eye}
            title={selectedApproval.summary}
            description={t("generalManager.inlineDecisionContext")}
            headerActions={
              <Button variant="outline" size="sm" onClick={closeApproval}>
                {t("generalManager.backToApprovalQueue")}
              </Button>
            }
          >
            <SummaryGrid columns={4}>
              <SummaryItem label={t("generalManager.reference")} value={shortId(selectedApproval.id)} />
              <SummaryItem label={t("generalManager.type")} value={t(typeKey[selectedApproval.type])} />
              <SummaryItem label={t("generalManager.requester")} value={selectedApproval.requester} />
              <SummaryItem label={t("generalManager.department")} value={t(departmentKey[selectedApproval.department])} />
              <SummaryItem label={t("generalManager.sourceLocation")} value={selectedApproval.sourceLocationId ?? t("generalManager.notAvailable")} />
              <SummaryItem label={t("generalManager.slaAge")} value={selectedApproval.age ?? formatDuration(selectedApproval.ageMinutes ?? 0, t)} tone={selectedApproval.risk === "Critical" || selectedApproval.risk === "High" ? "warning" : "info"} />
              <SummaryItem label={t("generalManager.costImpact")} value={formatMoney(selectedApproval.amountImpact)} />
              <SummaryItem label={t("generalManager.evidence")} value={selectedApproval.evidenceStatus ?? t("generalManager.notAvailable")} tone={selectedApproval.evidenceStatus === "Not provided" ? "warning" : "info"} />
              <SummaryItem wide label={t("generalManager.notes")} value={selectedApproval.notes ?? t("generalManager.noNotes")} />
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
                <Button variant="outline" size="sm" onClick={() => { setPartialFor(null); closeApproval(); }}>
                  {t("Cancel partial decision", "إلغاء القرار الجزئي")}
                </Button>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "Approved quantities default to the available Main Inventory stock per line. You will provide the reason when confirming.",
                    "تفترض الكميات المعتمدة المخزون المتاح لكل بند. ستقدم السبب عند التأكيد.",
                  )}
                </p>
              </div>
            ) : null}
          </SectionCard>
          ) : null}
        </section>

        <div id="discrepancies-table" className="scroll-mt-20">
          <DiscrepanciesTable
            rows={data.discrepancies}
            deciding={workspace.deciding}
            onClose={openCloseDiscrepancy}
          />
        </div>

        <section id="operational-insights" className="scroll-mt-20 space-y-4 sm:space-y-5">
          <OperationalSignalsSection rows={data.signals} />
        </section>

        <ConfirmDialog
          open={reasonPrompt !== null}
          onOpenChange={(open) => {
            if (!open) {
              setReasonPrompt(null);
              setDecisionReason("");
            }
          }}
          title={reasonPrompt?.kind === "reject"
            ? t("Reject approval", "رفض الاعتماد")
            : t("Confirm partial approval", "تأكيد الاعتماد الجزئي")}
          description={reasonPrompt?.kind === "reject"
            ? t("Provide the rejection reason recorded with this decision.", "أدخل سبب الرفض الذي سيُسجل مع هذا القرار.")
            : t("Provide the reason for approving a reduced quantity.", "أدخل سبب اعتماد كمية مخفضة.")}
          confirmLabel={reasonPrompt?.kind === "reject" ? t("generalManager.reject") : t("Confirm", "تأكيد")}
          cancelLabel={t("Cancel", "إلغاء")}
          variant={reasonPrompt?.kind === "reject" ? "destructive" : "default"}
          onConfirm={confirmReasonedDecision}
        >
          <FieldBlock
            label={reasonPrompt?.kind === "reject"
              ? t("Rejection reason", "سبب الرفض")
              : t("Partial approval reason", "سبب الاعتماد الجزئي")}
            required
          >
            <Textarea
              className="min-h-24"
              value={decisionReason}
              onChange={(event) => setDecisionReason(event.target.value)}
            />
          </FieldBlock>
        </ConfirmDialog>

        <ConfirmDialog
          open={closePrompt !== null}
          onOpenChange={(open) => {
            if (!open) {
              setClosePrompt(null);
              setResolutionNote("");
            }
          }}
          title={t("Close discrepancy", "إغلاق تباين")}
          description={t(
            "Review what was actually dispatched versus received, then record how this was resolved.",
            "راجع ما تم صرفه فعليًا مقابل ما تم استلامه، ثم سجّل كيفية حل هذا الاختلاف.",
          )}
          confirmLabel={t("Close discrepancy", "إغلاق تباين")}
          cancelLabel={t("Cancel", "إلغاء")}
          onConfirm={confirmCloseDiscrepancy}
        >
          {closePrompt?.lines && closePrompt.lines.length > 0 ? (
            <div className="mb-4">
              <DataTableScroll>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="ps-4">{t("generalManager.sku")}</TableHead>
                      <TableHead className="text-end">{t("branchDistribution.dispatchedQuantity")}</TableHead>
                      <TableHead className="text-end">{t("branchDistribution.receivedQuantity")}</TableHead>
                      <TableHead className="text-end">{t("branchDistribution.discrepancyQuantity")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {closePrompt.lines.map((line) => (
                      <TableRow key={`${line.skuCode}-${line.dispatchedQtyG}-${line.receivedQtyG}`}>
                        <TableCell className="ps-4 font-mono text-xs">{line.skuCode}</TableCell>
                        <TableCell className="text-end font-mono text-xs tabular-nums">{formatGrams(line.dispatchedQtyG)}</TableCell>
                        <TableCell className="text-end font-mono text-xs tabular-nums">{formatGrams(line.receivedQtyG)}</TableCell>
                        <TableCell className="text-end font-mono text-xs font-semibold tabular-nums text-danger-foreground">
                          {formatGrams(Math.abs(line.dispatchedQtyG - line.receivedQtyG))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </div>
          ) : null}
          {closePrompt?.source === "Kitchen" ? (
            <FieldBlock label={t("What happened to the missing stock", "ما الذي حدث للكمية الناقصة")} required className="mb-4">
              <Select value={disposition} onValueChange={(value) => setDisposition(value as KitchenDiscrepancyDisposition)}>
                <SelectTrigger aria-label={t("What happened to the missing stock", "ما الذي حدث للكمية الناقصة")}>
                  <SelectValue placeholder={t("Choose a reason", "اختر السبب")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOST_IN_TRANSIT">
                    {t("Lost or damaged in transit — write off as a stock loss", "فُقد أو تلف أثناء النقل — يُشطب كخسارة مخزون")}
                  </SelectItem>
                  <SelectItem value="NEVER_LEFT_SOURCE">
                    {t("Never actually left the source — credit it back", "لم يغادر المصدر فعليًا — يُعاد إضافته للمخزون")}
                  </SelectItem>
                  <SelectItem value="OTHER">
                    {t("Other — no stock impact", "أخرى — بدون أثر على المخزون")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FieldBlock>
          ) : null}
          {closePrompt?.source === "Kitchen" ? (
            <label className="mb-4 flex cursor-pointer items-start gap-2.5 text-sm">
              <Checkbox
                className="mt-0.5"
                checked={createFollowUpRequest}
                onCheckedChange={(checked) => setCreateFollowUpRequest(checked === true)}
              />
              <span>
                {t("Still needed — create a follow-up request for the missing quantity", "لا تزال مطلوبة — إنشاء طلب متابعة للكمية الناقصة")}
              </span>
            </label>
          ) : null}
          <FieldBlock label={t("Resolution note", "ملاحظة الحل")} required>
            <Textarea
              className="min-h-24"
              value={resolutionNote}
              onChange={(event) => setResolutionNote(event.target.value)}
              placeholder={t(
                "What was found and how was it resolved? (e.g. recounted with the branch, accepted as a weighing variance, damaged in transit)",
                "ما الذي تم التوصل إليه وكيف تم حله؟",
              )}
            />
          </FieldBlock>
        </ConfirmDialog>

      </PageContainer>
    </ProtectedRoute>
  );
}

function OperationalSignalsSection({ rows }: { rows: GmOperationalSignal[] }) {
  const { t } = useFactoryTranslation();
  return (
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
              <TableActionHead actionCount={1}>{t("generalManager.actions")}</TableActionHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className={toneRowBg[row.tone]}>
                <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id)}</TableCell>
                <TableCell>{t(signalAreaKey[row.area] ?? row.area)}</TableCell>
                <TableCell>{t(row.titleKey, { count: row.titleCount })}</TableCell>
                <TableCell>{roleLabel(row.owner, t)}</TableCell>
                <TableCell><ToneBadge label={t(signalStatusKey[row.status])} tone={row.tone} /></TableCell>
                <TableActionCell actionCount={1}>
                  <TableActionButton label={`${t("generalManager.openSignal")} ${row.id}`} tooltip={t("generalManager.openSignal")} asChild>
                    <Link href={row.linkedRoute}><ExternalLink className="size-3" /></Link>
                  </TableActionButton>
                </TableActionCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTableScroll>
    </SectionCard>
  );
}
export function GmOperationsPage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ anyOf: ["approvals.view", "admin.dashboard.view"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ anyOf: ["approvals.view", "admin.dashboard.view"] }}>
        <PageError title={t("generalManager.couldnTLoadOperations")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ anyOf: ["approvals.view", "admin.dashboard.view"] }}>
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
                  <TableActionHead actionCount={1}>{t("generalManager.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.signals.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[row.tone]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id)}</TableCell>
                    <TableCell>{t(signalAreaKey[row.area] ?? row.area)}</TableCell>
                    <TableCell>{t(row.titleKey, { count: row.titleCount })}</TableCell>
                    <TableCell>{roleLabel(row.owner, t)}</TableCell>
                    <TableCell><ToneBadge label={t(signalStatusKey[row.status])} tone={row.tone} /></TableCell>
                <TableActionCell actionCount={1}>
                      <TableActionButton label={t(`Open ${row.id}`, `فتح ${row.id}`)} tooltip={t("generalManager.openSignal")} asChild>
                        <Link href={row.linkedRoute}><ExternalLink className="size-3" /></Link>
                      </TableActionButton>
                </TableActionCell>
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
      <ProtectedRoute check={{ allOf: ["admin.dashboard.view"] }}>
        <PageLoading variant="detail" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["admin.dashboard.view"] }}>
        <PageError title={t("generalManager.couldnTLoadAnalytics")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["admin.dashboard.view"] }}>
      <PageContainer spacing="loose">
        <GmHeader
          title={t("generalManager.executiveMetrics")}
          description={t("executiveMetrics.pageDescription")}
          showActions={false}
        />
        <ExecutiveMetricsDashboard analytics={data.analytics} generatedAt={data.generatedAt} />
      </PageContainer>
    </ProtectedRoute>
  );
}
