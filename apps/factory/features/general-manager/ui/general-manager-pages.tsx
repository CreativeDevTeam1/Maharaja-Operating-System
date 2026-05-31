"use client";

import Link from "next/link";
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
  Scale,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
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
  PageError,
  PageHeader,
  PageLoading,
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
import type {
  GmApproval,
  GmApprovalStatus,
  GmApprovalType,
  GmKpiIconKey,
  GmRisk,
} from "../domain/types";

type Bilingual = readonly [string, string];

const kpiIcon: Record<GmKpiIconKey, LucideIcon> = {
  approvals: ClipboardCheck,
  risk: ShieldAlert,
  exposure: Boxes,
  resolved: CheckCircle2,
};

const kpiLabel: Record<GmKpiIconKey, Bilingual> = {
  approvals: ["Pending approvals", "الاعتمادات المعلقة"],
  risk: ["Operational risk", "المخاطر التشغيلية"],
  exposure: ["Inventory exposure", "التعرض المخزوني"],
  resolved: ["Resolved today", "تم حلها اليوم"],
};

const approvalStatusLabel: Record<GmApprovalStatus, Bilingual> = {
  Pending: ["Pending", "بانتظار"],
  Approved: ["Approved", "معتمد"],
  Rejected: ["Rejected", "مرفوض"],
  Escalated: ["Escalated", "مُصعّد"],
};

const riskLabel: Record<GmRisk, Bilingual> = {
  Critical: ["Critical", "حرجة"],
  High: ["High", "عالية"],
  Medium: ["Medium", "متوسطة"],
  Low: ["Low", "منخفضة"],
};

const typeLabel: Record<GmApprovalType, Bilingual> = {
  "Kitchen Request": ["Kitchen Request", "طلب مطبخ"],
  "Inventory Adjustment": ["Inventory Adjustment", "تسوية مخزون"],
  "Employee Consumption": ["Employee Consumption", "استهلاك موظفين"],
  "Branch Distribution": ["Branch Distribution", "توزيع فروع"],
  "Spoilage / Theft": ["Spoilage / Theft", "تلف / سرقة"],
};

const departmentLabel: Record<GmApproval["department"], Bilingual> = {
  Inventory: ["Inventory", "المخزون"],
  "Main Kitchen": ["Main Kitchen", "المطبخ الرئيسي"],
  Spices: ["Spices", "التوابل"],
  Warehouse: ["Warehouse", "المستودع"],
};

const signalAreaLabel: Record<string, Bilingual> = {
  Inventory: ["Inventory", "المخزون"],
  "Main Kitchen": ["Main Kitchen", "المطبخ الرئيسي"],
  Spices: ["Spices", "التوابل"],
  "Finance Export": ["Finance Export", "تصدير المالية"],
  Delivery: ["Delivery", "التسليم"],
};

const analyticsCopy: Record<string, { label: Bilingual; target: Bilingual }> = {
  "Approval SLA": { label: ["Approval SLA", "مهلة الاعتماد"], target: ["Target 95%", "الهدف 95%"] },
  "Kitchen fulfillment": { label: ["Kitchen fulfillment", "تنفيذ المطبخ"], target: ["Target 97%", "الهدف 97%"] },
  "Inventory exceptions": { label: ["Inventory exceptions", "استثناءات المخزون"], target: ["Target < 6", "الهدف < 6"] },
  "Finance export health": { label: ["Finance export health", "صحة تصدير المالية"], target: ["Target 99%", "الهدف 99%"] },
  "Delivery closure": { label: ["Delivery closure", "إغلاق التسليم"], target: ["Target 96%", "الهدف 96%"] },
  "Governed stock impact": { label: ["Governed stock impact", "أثر المخزون الخاضع للحوكمة"], target: ["Review daily", "مراجعة يومية"] },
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
          <Button variant="outline" size="sm" asChild><Link href="/dashboard/general-manager/operations">{t("Operations", "العمليات")}</Link></Button>
          <Button size="sm" asChild><Link href="/dashboard/general-manager/approvals"><ClipboardCheck className="size-3.5" />{t("Approval queue", "قائمة الاعتماد")}</Link></Button>
        </>
      }
    />
  );
}

function ApprovalsTable({ rows }: { rows: GmApproval[] }) {
  const { t } = useFactoryTranslation();
  return (
    <SectionCard
      icon={ClipboardCheck}
      title={t("Approval Queue", "قائمة الاعتماد")}
      description={t("Governed requests that control stock, cost, or operational risk.", "الطلبات الخاضعة للحوكمة التي تتحكم في المخزون أو التكلفة أو المخاطر التشغيلية.")}
      contentPadding="bare"
    >
      <DataTableScroll>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="ps-4">{t("Reference", "المرجع")}</TableHead>
              <TableHead>{t("Type", "النوع")}</TableHead>
              <TableHead>{t("Department", "القسم")}</TableHead>
              <TableHead>{t("Summary", "الملخص")}</TableHead>
              <TableHead>{t("Quantity", "الكمية")}</TableHead>
              <TableHead>{t("Impact", "الأثر")}</TableHead>
              <TableHead>{t("Risk", "المخاطر")}</TableHead>
              <TableHead>{t("Status", "الحالة")}</TableHead>
              <StickyActionsHead minWidth="11rem">{t("Decision", "القرار")}</StickyActionsHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className={toneRowBg[riskTone[row.risk]]}>
                <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                <TableCell>{t(...typeLabel[row.type])}</TableCell>
                <TableCell>{t(...departmentLabel[row.department])}</TableCell>
                <TableCell className="min-w-64 text-xs text-muted-foreground">{row.summary}<div className="mt-1 text-[11px]">{t("Requester", "مقدم الطلب")}: {row.requester} / {row.age}</div></TableCell>
                <TableCell className="font-mono text-xs">{formatGrams(row.quantityGrams)}</TableCell>
                <TableCell className="font-mono text-xs">{formatMoney(row.amountImpact)}</TableCell>
                <TableCell><ToneBadge label={t(...riskLabel[row.risk])} tone={riskTone[row.risk]} /></TableCell>
                <TableCell><ToneBadge label={t(...approvalStatusLabel[row.status])} tone={approvalTone[row.status]} /></TableCell>
                <StickyActionsCell>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon-xs" variant="outline" aria-label={t(`Open ${row.id}`, `فتح ${row.id}`)}><Eye className="size-3" /></Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("Open record", "فتح السجل")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon-xs" aria-label={t(`Approve ${row.id}`, `اعتماد ${row.id}`)}><CheckCircle2 className="size-3" /></Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("Approve", "اعتماد")}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="icon-xs" variant="destructive" aria-label={t(`Reject ${row.id}`, `رفض ${row.id}`)}><XCircle className="size-3" /></Button>
                    </TooltipTrigger>
                    <TooltipContent>{t("Reject", "رفض")}</TooltipContent>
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

export function GeneralManagerDashboardPage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
        <PageError title={t("Couldn't load GM workspace", "تعذر تحميل مساحة عمل المدير العام")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer spacing="loose">
        <GmHeader
          title={t("General Manager Dashboard", "لوحة المدير العام")}
          description={t(
            "Cross-functional visibility and approval control across Inventory, Main Kitchen, Spices, warehouse, delivery, and Finance app export.",
            "رؤية شاملة عبر الأقسام وتحكم في الاعتماد عبر المخزون والمطبخ الرئيسي والتوابل والمستودع والتسليم وتصدير تطبيق المالية.",
          )}
        />
        <StatusBanner
          tone="danger"
          title={t("3 critical decisions need review", "3 قرارات حرجة تحتاج مراجعة")}
          description={t(
            "High-value spice request, inventory variance, and missing stock incident are waiting for GM action.",
            "طلب توابل عالي القيمة وفرق مخزون وحادثة نقص مخزون بانتظار إجراء المدير العام.",
          )}
        />

        <MiniKpiGrid>
          {data.kpis.map((item) => <MiniKpi key={item.id} icon={kpiIcon[item.iconKey]} label={t(...kpiLabel[item.iconKey])} value={item.value} sub={item.sub} tone={item.tone} />)}
        </MiniKpiGrid>

        <ApprovalsTable rows={data.approvals.slice(0, 5)} />
        <ValidationPanel
          icon={ShieldAlert}
          title={t("Governance Controls", "ضوابط الحوكمة")}
          description={t("GM actions are final operational gates before stock and cost effects are applied.", "إجراءات المدير العام هي البوابات التشغيلية النهائية قبل تطبيق آثار المخزون والتكلفة.")}
          actions={
            <>
              <Button className="w-full gap-1.5" asChild><Link href="/dashboard/general-manager/approvals"><ClipboardCheck className="size-3.5" />{t("Review approvals", "مراجعة الاعتمادات")}</Link></Button>
              <Button variant="outline" className="w-full gap-1.5" asChild><Link href="/dashboard/general-manager/analytics"><BarChart3 className="size-3.5" />{t("View analytics", "عرض التحليلات")}</Link></Button>
            </>
          }
        >
          <ValidationItem label={t("Inventory and kitchen changes stay blocked before approval", "تبقى تغييرات المخزون والمطبخ محظورة قبل الاعتماد")} ok detail={t("Pending records do not deduct stock.", "السجلات المعلقة لا تخصم من المخزون.")} />
          <ValidationItem label={t("Critical items require reasoned decision", "العناصر الحرجة تتطلب قرارا مبررا")} ok={false} detail={t("Three critical records need GM review.", "ثلاثة سجلات حرجة تحتاج مراجعة المدير العام.")} />
          <ValidationItem label={t("Finance app remains owner of accounting outcomes", "يظل تطبيق المالية مالك النتائج المحاسبية")} ok detail={t("Factory OS only exports operational truth.", "نظام المصنع يصدّر الحقيقة التشغيلية فقط.")} />
        </ValidationPanel>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function GmApprovalsPage() {
  const { t } = useFactoryTranslation();
  const workspace = useGeneralManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.gm.approve"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.gm.approve"] }}>
        <PageError title={t("Couldn't load approval queue", "تعذر تحميل قائمة الاعتماد")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.approve"] }}>
      <PageContainer>
        <GmHeader
          title={t("GM Approval Queue", "قائمة اعتماد المدير العام")}
          description={t("Approve, reject, or escalate governed workflows with complete operational context.", "اعتمد أو ارفض أو صعّد سير العمل الخاضع للحوكمة مع سياق تشغيلي كامل.")}
        />
        <StatusBanner
          tone="warning"
          title={t("Decision notes required", "ملاحظات القرار مطلوبة")}
          description={t("Critical approvals require a GM reason before the workflow can continue.", "الاعتمادات الحرجة تتطلب سببا من المدير العام قبل أن يستمر سير العمل.")}
        />
        <ApprovalsTable rows={data.approvals} />
        <OutcomeList
          icon={Scale}
          title={t("Decision Panel", "لوحة القرار")}
          description={t("Preview of the decision rules shown when a queue item is selected.", "معاينة قواعد القرار التي تظهر عند تحديد عنصر من القائمة.")}
          actions={
            <>
              <Button className="w-full gap-1.5"><CheckCircle2 className="size-3.5" />{t("Approve selected", "اعتماد المحدد")}</Button>
              <Button variant="destructive" className="w-full gap-1.5"><XCircle className="size-3.5" />{t("Reject selected", "رفض المحدد")}</Button>
            </>
          }
        >
          <OutcomeRow icon={ClipboardCheck} label={t("Workflow effect", "أثر سير العمل")} value={t("Approval releases the record to Inventory or Kitchen execution.", "الاعتماد يحرر السجل لتنفيذ المخزون أو المطبخ.")} />
          <OutcomeRow icon={AlertTriangle} label={t("Risk effect", "أثر المخاطر")} value={t("Rejection keeps stock unchanged and records GM reason.", "الرفض يبقي المخزون دون تغيير ويسجل سبب المدير العام.")} />
          <FieldBlock label={t("GM decision note", "ملاحظة قرار المدير العام")}><Textarea className="min-h-24" placeholder={t("Reason, condition, or escalation note", "سبب أو شرط أو ملاحظة تصعيد")} /></FieldBlock>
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
      <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
        <PageError title={t("Couldn't load operations", "تعذر تحميل العمليات")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <GmHeader
          title={t("Operations Monitoring", "مراقبة العمليات")}
          description={t("GM visibility across Inventory Manager and Kitchen Manager workflows.", "رؤية المدير العام عبر سير عمل مدير المخزون ومدير المطبخ.")}
        />
        <SectionCard
          icon={Activity}
          title={t("Operational Signals", "الإشارات التشغيلية")}
          description={t("Actionable signals from inventory, kitchens, delivery, and Finance app export.", "إشارات قابلة للتنفيذ من المخزون والمطابخ والتسليم وتصدير تطبيق المالية.")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("Signal", "الإشارة")}</TableHead>
                  <TableHead>{t("Area", "المنطقة")}</TableHead>
                  <TableHead>{t("Title", "العنوان")}</TableHead>
                  <TableHead>{t("Owner", "المسؤول")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <StickyActionsHead minWidth="8rem">{t("Actions", "الإجراءات")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.signals.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[row.tone]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{t(...(signalAreaLabel[row.area] ?? ([row.area, row.area] as Bilingual)))}</TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell><ToneBadge label={row.status} tone={row.tone} /></TableCell>
                    <StickyActionsCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button size="icon-xs" variant="outline" asChild aria-label={t(`Open ${row.id}`, `فتح ${row.id}`)}><Link href={row.linkedRoute}><ExternalLink className="size-3" /></Link></Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("Open signal", "فتح الإشارة")}</TooltipContent>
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
      <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
        <PageLoading variant="detail" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
        <PageError title={t("Couldn't load analytics", "تعذر تحميل التحليلات")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <GmHeader
          title={t("GM Analytics", "تحليلات المدير العام")}
          description={t("Read-only performance indicators for approval speed, fulfillment, exceptions, and export health.", "مؤشرات أداء للقراءة فقط لسرعة الاعتماد والتنفيذ والاستثناءات وصحة التصدير.")}
        />
        <SectionCard
          icon={BarChart3}
          title={t("Executive Metrics", "المؤشرات التنفيذية")}
          description={t("High-level signals for daily operating review.", "إشارات عالية المستوى للمراجعة التشغيلية اليومية.")}
        >
          <MetricGrid columns={3}>
            {data.analytics.map((item) => {
              const copy = analyticsCopy[item.label];
              const label = copy ? `${t(...copy.label)} - ${t(...copy.target)}` : `${item.label} - ${item.target}`;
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
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <GmHeader
          title={t("Governance Rules", "قواعد الحوكمة")}
          description={t("Permission-based visibility, approval logic, and business boundaries for GM-controlled workflows.", "رؤية قائمة على الصلاحيات ومنطق الاعتماد وحدود العمل لسير العمل الذي يتحكم به المدير العام.")}
        />
        <SectionCard
          icon={ShieldAlert}
          title={t("Permission and Workflow Boundaries", "حدود الصلاحيات وسير العمل")}
          description={t("General Manager controls factory governance but does not own standalone Finance app accounting outcomes.", "يتحكم المدير العام في حوكمة المصنع لكنه لا يملك النتائج المحاسبية في تطبيق المالية المستقل.")}
        >
          <SummaryGrid columns={3}>
            <SummaryItem label={t("Can approve", "يمكنه الاعتماد")} value={t("Kitchen, adjustment, consumption, branch distribution", "المطبخ والتسوية والاستهلاك وتوزيع الفروع")} tone="success" />
            <SummaryItem label={t("Can monitor", "يمكنه المراقبة")} value={t("Inventory Manager and Kitchen Manager workflows", "سير عمل مدير المخزون ومدير المطبخ")} tone="info" />
            <SummaryItem label={t("Cannot do", "لا يمكنه")} value={t("Mark invoices paid or reconcile accounting records", "تعليم الفواتير كمدفوعة أو تسوية السجلات المحاسبية")} tone="warning" />
            <SummaryItem label={t("Shared sections", "الأقسام المشتركة")} value={t("Dashboard, alerts, notifications, export status", "اللوحة والتنبيهات والإشعارات وحالة التصدير")} tone="info" />
            <SummaryItem label={t("Restricted sections", "الأقسام المقيدة")} value={t("Accounting actions in Finance app", "الإجراءات المحاسبية في تطبيق المالية")} tone="warning" />
            <SummaryItem label={t("Audit behavior", "سلوك التدقيق")} value={t("Every decision creates an audit trail", "كل قرار ينشئ سجل تدقيق")} tone="success" />
          </SummaryGrid>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
