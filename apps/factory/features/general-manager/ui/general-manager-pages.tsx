"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Eye,
  Gauge,
  Scale,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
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
  PageHeader,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  SummaryGrid,
  SummaryItem,
  ValidationItem,
  ValidationPanel,
} from "@/components";
import { formatGrams, formatMoney, toneBadge, toneRowBg, useFactoryTranslation, type Tone } from "@/lib";
import { useGeneralManagerWorkspace } from "../application/use-general-manager-workspace";
import type { GmApprovalStatus, GmRisk } from "../domain/types";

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
          <Button variant="outline" size="sm" asChild><Link href="/dashboard/general-manager/operations">{t("Operations", "Operations")}</Link></Button>
          <Button size="sm" asChild><Link href="/dashboard/general-manager/approvals"><ClipboardCheck className="size-3.5" />{t("Approval queue", "Approval queue")}</Link></Button>
        </>
      }
    />
  );
}

export function GeneralManagerDashboardPage() {
  const { t } = useFactoryTranslation();
  const data = useGeneralManagerWorkspace();

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer spacing="loose">
        <GmHeader
          title={t("General Manager Dashboard", "General Manager Dashboard")}
          description={t("Cross-functional visibility and approval control across Inventory, Main Kitchen, Spices, warehouse, delivery, and Finance app export.", "Cross-functional visibility and approval control across Inventory, Main Kitchen, Spices, warehouse, delivery, and Finance app export.")}
        />
        <StatusBanner tone="danger" title={t("3 critical decisions need review", "3 critical decisions need review")} description={t("High-value spice request, inventory variance, and missing stock incident are waiting for GM action.", "High-value spice request, inventory variance, and missing stock incident are waiting for GM action.")} />

        <MiniKpiGrid>
          {data.kpis.map((item) => <MiniKpi key={item.id} icon={item.icon} label={item.label} value={item.value} sub={item.sub} tone={item.tone} />)}
        </MiniKpiGrid>

          <ApprovalsTable limit={5} />
          <ValidationPanel
            icon={ShieldAlert}
            title={t("Governance Controls", "Governance Controls")}
            description={t("GM actions are final operational gates before stock and cost effects are applied.", "GM actions are final operational gates before stock and cost effects are applied.")}
            actions={
              <>
                <Button className="w-full gap-1.5" asChild><Link href="/dashboard/general-manager/approvals"><ClipboardCheck className="size-3.5" />{t("Review approvals", "Review approvals")}</Link></Button>
                <Button variant="outline" className="w-full gap-1.5" asChild><Link href="/dashboard/general-manager/analytics"><BarChart3 className="size-3.5" />{t("View analytics", "View analytics")}</Link></Button>
              </>
            }
          >
            <ValidationItem label={t("Inventory and kitchen changes stay blocked before approval", "Inventory and kitchen changes stay blocked before approval")} ok detail={t("Pending records do not deduct stock.", "Pending records do not deduct stock.")} />
            <ValidationItem label={t("Critical items require reasoned decision", "Critical items require reasoned decision")} ok={false} detail={t("Three critical records need GM review.", "Three critical records need GM review.")} />
            <ValidationItem label={t("Finance app remains owner of accounting outcomes", "Finance app remains owner of accounting outcomes")} ok detail={t("Factory OS only exports operational truth.", "Factory OS only exports operational truth.")} />
          </ValidationPanel>
      </PageContainer>
    </ProtectedRoute>
  );
}

function ApprovalsTable({ limit }: { limit?: number }) {
  const { t } = useFactoryTranslation();
  const data = useGeneralManagerWorkspace();
  const rows = limit ? data.approvals.slice(0, limit) : data.approvals;
  return (
    <SectionCard icon={ClipboardCheck} title={t("Approval Queue", "Approval Queue")} description={t("Governed requests that control stock, cost, or operational risk.", "Governed requests that control stock, cost, or operational risk.")} contentPadding="bare">
      <DataTableScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="ps-4">Reference</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Summary</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Impact</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead>Status</TableHead>
              <StickyActionsHead minWidth="11rem">Decision</StickyActionsHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className={toneRowBg[riskTone[row.risk]]}>
                <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                <TableCell>{row.type}</TableCell>
                <TableCell>{row.department}</TableCell>
                <TableCell className="min-w-64 text-xs text-muted-foreground">{row.summary}<div className="mt-1 text-[11px]">Requester: {row.requester} / {row.age}</div></TableCell>
                <TableCell className="font-mono text-xs">{formatGrams(row.quantityGrams)}</TableCell>
                <TableCell className="font-mono text-xs">{formatMoney(row.amountImpact)}</TableCell>
                <TableCell><ToneBadge label={row.risk} tone={riskTone[row.risk]} /></TableCell>
                <TableCell><ToneBadge label={row.status} tone={approvalTone[row.status]} /></TableCell>
                <StickyActionsCell>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon-xs" variant="outline" aria-label={t(`Open ${row.id}`, `Open ${row.id}`)}><Eye className="size-3" /></Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("Open record", "Open record")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon-xs" aria-label={t(`Approve ${row.id}`, `Approve ${row.id}`)}><CheckCircle2 className="size-3" /></Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("Approve", "Approve")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon-xs" variant="destructive" aria-label={t(`Reject ${row.id}`, `Reject ${row.id}`)}><XCircle className="size-3" /></Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("Reject", "Reject")}</TooltipContent>
                  </Tooltip>
                </StickyActionsCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataTableScroll>
    </SectionCard>
  );
}

export function GmApprovalsPage() {
  const { t } = useFactoryTranslation();
  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.approve"] }}>
      <PageContainer>
        <GmHeader title={t("GM Approval Queue", "GM Approval Queue")} description={t("Approve, reject, or escalate governed workflows with complete operational context.", "Approve, reject, or escalate governed workflows with complete operational context.")} />
        <StatusBanner tone="warning" title={t("Decision notes required", "Decision notes required")} description={t("Critical approvals require a GM reason before the workflow can continue.", "Critical approvals require a GM reason before the workflow can continue.")} />
          <ApprovalsTable />
          <OutcomeList
            icon={Scale}
            title={t("Decision Panel", "Decision Panel")}
            description={t("Preview of the decision rules shown when a queue item is selected.", "Preview of the decision rules shown when a queue item is selected.")}
            actions={
              <>
                <Button className="w-full gap-1.5"><CheckCircle2 className="size-3.5" />{t("Approve selected", "Approve selected")}</Button>
                <Button variant="destructive" className="w-full gap-1.5"><XCircle className="size-3.5" />{t("Reject selected", "Reject selected")}</Button>
              </>
            }
          >
            <OutcomeRow icon={ClipboardCheck} label={t("Workflow effect", "Workflow effect")} value={t("Approval releases the record to Inventory or Kitchen execution.", "Approval releases the record to Inventory or Kitchen execution.")} />
            <OutcomeRow icon={AlertTriangle} label={t("Risk effect", "Risk effect")} value={t("Rejection keeps stock unchanged and records GM reason.", "Rejection keeps stock unchanged and records GM reason.")} />
            <FieldBlock label={t("GM decision note", "GM decision note")}><Textarea className="min-h-24" placeholder="Reason, condition, or escalation note" /></FieldBlock>
          </OutcomeList>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function GmOperationsPage() {
  const { t } = useFactoryTranslation();
  const data = useGeneralManagerWorkspace();
  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <GmHeader title={t("Operations Monitoring", "Operations Monitoring")} description={t("GM visibility across Inventory Manager and Kitchen Manager workflows.", "GM visibility across Inventory Manager and Kitchen Manager workflows.")} />
        <SectionCard icon={Activity} title={t("Operational Signals", "Operational Signals")} description={t("Actionable signals from inventory, kitchens, delivery, and Finance app export.", "Actionable signals from inventory, kitchens, delivery, and Finance app export.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader><TableRow><TableHead className="ps-4">Signal</TableHead><TableHead>Area</TableHead><TableHead>Title</TableHead><TableHead>Owner</TableHead><TableHead>Status</TableHead><StickyActionsHead minWidth="8rem">Actions</StickyActionsHead></TableRow></TableHeader>
              <TableBody>
                {data.signals.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[row.tone]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{row.area}</TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell><ToneBadge label={row.status} tone={row.tone} /></TableCell>
                    <StickyActionsCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button size="icon-xs" variant="outline" asChild aria-label={t(`Open ${row.id}`, `Open ${row.id}`)}><Link href={row.linkedRoute}><ExternalLink className="size-3" /></Link></Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("Open signal", "Open signal")}</TooltipContent>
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
  const data = useGeneralManagerWorkspace();
  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <GmHeader title={t("GM Analytics", "GM Analytics")} description={t("Read-only performance indicators for approval speed, fulfillment, exceptions, and export health.", "Read-only performance indicators for approval speed, fulfillment, exceptions, and export health.")} />
        <SectionCard icon={BarChart3} title={t("Executive Metrics", "Executive Metrics")} description={t("High-level signals for daily operating review.", "High-level signals for daily operating review.")}>
          <MetricGrid columns={3}>
            {data.analytics.map((item) => <Metric key={item.label} icon={Gauge} label={`${item.label} - ${item.target}`} value={item.value} tone={metricTone(item.tone)} />)}
          </MetricGrid>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function GmGovernancePage() {
  const { t } = useFactoryTranslation();
  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <GmHeader title={t("Governance Rules", "Governance Rules")} description={t("Permission-based visibility, approval logic, and business boundaries for GM-controlled workflows.", "Permission-based visibility, approval logic, and business boundaries for GM-controlled workflows.")} />
        <SectionCard icon={ShieldAlert} title={t("Permission and Workflow Boundaries", "Permission and Workflow Boundaries")} description={t("General Manager controls factory governance but does not own standalone Finance app accounting outcomes.", "General Manager controls factory governance but does not own standalone Finance app accounting outcomes.")}>
          <SummaryGrid columns={3}>
            <SummaryItem label="Can approve" value="Kitchen, adjustment, consumption, branch distribution" tone="success" />
            <SummaryItem label="Can monitor" value="Inventory Manager and Kitchen Manager workflows" tone="info" />
            <SummaryItem label="Cannot do" value="Mark invoices paid or reconcile accounting records" tone="warning" />
            <SummaryItem label="Shared sections" value="Dashboard, alerts, notifications, export status" tone="info" />
            <SummaryItem label="Restricted sections" value="Accounting actions in Finance app" tone="warning" />
            <SummaryItem label="Audit behavior" value="Every decision creates an audit trail" tone="success" />
          </SummaryGrid>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
