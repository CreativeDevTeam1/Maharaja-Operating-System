"use client";

import * as React from "react";
import { Fragment } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Boxes,
  ChefHat,
  ClipboardList,
  FileSpreadsheet,
  FileWarning,
  PackageCheck,
  Search,
  Send,
  Timer,
  Truck,
  XCircle,
} from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
  CardHeaderFilters,
  DetailsDialogGrid,
  DetailsDialogItem,
  DetailsDialogSection,
  Input,
  Label,
  notify,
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
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
  ViewDetailsDialog,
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
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
} from "@/components";
import { reportExportApi } from "@/lib/api";
import { backendValueLabel, downloadBlob, formatDateTime, formatGrams, shortId, toneBadge, toneRowBg, useFactoryTranslation,
  useLocationNames, type Tone } from "@/lib";
import { useKitchenManagerWorkspace } from "../application/use-kitchen-manager-workspace";
import { CreateKitchenRequestDialog } from "./create-kitchen-request-dialog";
import { KitchenDecisionDialog } from "./kitchen-decision-dialog";
import { KitchenRequestChainSection } from "./kitchen-request-chain";
import type {
  KitchenAlertPriority,
  KitchenConsumption,
  KitchenDelivery,
  KitchenDeliveryLine,
  KitchenDeliveryStatus,
  KitchenRequest,
  KitchenRequestItem,
  KitchenRequestStatus,
} from "../domain/types";

const requestStatusKey: Record<KitchenRequestStatus, string> = {
  Draft: "kitchenManager.requestStatus.draft",
  "Pending approval": "kitchenManager.requestStatus.pendingApproval",
  "Awaiting stock": "kitchenManager.requestStatus.awaitingStock",
  Approved: "kitchenManager.requestStatus.approved",
  "Partially Fulfilled": "kitchenManager.requestStatus.partiallyFulfilled",
  "In Transit": "kitchenManager.requestStatus.inTransit",
  Fulfilled: "kitchenManager.requestStatus.fulfilled",
  "Discrepancy Review": "kitchenManager.requestStatus.discrepancyReview",
  Rejected: "kitchenManager.requestStatus.rejected",
};

const deliveryStatusKey: Record<KitchenDeliveryStatus, string> = {
  "In transit": "kitchenManager.deliveryStatus.inTransit",
  "Ready for confirmation": "kitchenManager.deliveryStatus.ready",
  Partial: "kitchenManager.deliveryStatus.partial",
  Confirmed: "kitchenManager.deliveryStatus.confirmed",
  Exception: "kitchenManager.deliveryStatus.exception",
};

const consumptionStatusKey: Record<KitchenConsumption["status"], string> = {
  "On plan": "kitchenManager.consumptionStatus.onPlan",
  "Over plan": "kitchenManager.consumptionStatus.overPlan",
  "Under plan": "kitchenManager.consumptionStatus.underPlan",
};

const requestTone: Record<KitchenRequestStatus, Tone> = {
  Draft: "default",
  "Pending approval": "warning",
  // Info, not warning: nothing is wrong and nobody is late — it is simply not actionable
  // until goods arrive, and warning would put it in the approver's field of view for nothing.
  "Awaiting stock": "info",
  Approved: "info",
  "Partially Fulfilled": "warning",
  "In Transit": "info",
  Fulfilled: "success",
  "Discrepancy Review": "warning",
  Rejected: "danger",
};

const deliveryTone: Record<KitchenDeliveryStatus, Tone> = {
  "In transit": "info",
  "Ready for confirmation": "info",
  Partial: "warning",
  Confirmed: "success",
  Exception: "danger",
};

const priorityTone: Record<KitchenAlertPriority, Tone> = {
  Critical: "danger",
  High: "warning",
  Medium: "info",
};

function StatusBadge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <Badge variant="outline" className={toneBadge[tone]}>
      {label}
    </Badge>
  );
}

function KitchenDeliveryView({ row }: { row: KitchenDelivery }) {
  const { t, dir, language } = useFactoryTranslation();
  const locations = useLocationNames();

  return (
    <ViewDetailsDialog
      trigger={<TableActionButton label={t("kitchenManager.view")}><PackageCheck className="size-3" /></TableActionButton>}
      title={t("kitchenManager.deliveryConfirmation")}
      description={shortId(row.id, "DLV")}
      closeLabel={t("Close details", "إغلاق التفاصيل")}
      dir={dir}
      size="xl"
    >
      <DetailsDialogGrid>
        <DetailsDialogItem label={t("kitchenManager.request")} value={shortId(row.requestId, "KR")} />
        <DetailsDialogItem label={t("kitchenManager.area")} value={locations.resolveName(row.areaLocationId)} />
        <DetailsDialogItem label={t("kitchenManager.status")} value={<StatusBadge label={t(deliveryStatusKey[row.status])} tone={deliveryTone[row.status]} />} />
        <DetailsDialogItem label={t("kitchenManager.dispatched")} value={formatGrams(row.dispatchedGrams)} />
        <DetailsDialogItem label={t("kitchenManager.received")} value={formatGrams(row.receivedGrams)} />
        <DetailsDialogItem label={t("kitchenManager.variance")} value={formatGrams(row.varianceGrams)} valueClassName={row.varianceGrams < 0 ? "text-danger" : undefined} />
        <DetailsDialogItem label={t("Last update", "آخر تحديث")} value={<bdi>{formatDateTime(row.updatedAt, language)}</bdi>} />
      </DetailsDialogGrid>
      {row.lines?.length ? (
        <DetailsDialogSection title={t("Line details", "تفاصيل البنود")} icon={Boxes}>
          <Table layout="content" containerClassName="rounded-xl border border-border [scrollbar-gutter:auto]" className="[&_td:not(:last-child)]:border-e [&_th:not(:last-child)]:border-e">
            <TableHeader className="static">
              <TableRow>
                <TableHead className="w-12 text-center bg-muted/50 text-xs text-muted-foreground">#</TableHead>
                <TableHead className="w-full bg-muted/50 text-xs text-muted-foreground">{t("kitchenManager.sku")}</TableHead>
                <TableHead className="min-w-28 bg-muted/50 text-xs text-muted-foreground">{t("Requested", "المطلوب")}</TableHead>
                <TableHead className="min-w-28 bg-muted/50 text-xs text-muted-foreground">{t("kitchenManager.dispatched")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {row.lines.map((line, index) => (
                <TableRow key={line.id}>
                  <TableCell className="text-center text-xs text-muted-foreground">{index + 1}</TableCell>
                  <TableCell className="font-medium">{line.itemName}</TableCell>
                  <TableCell dir="ltr" className="text-end font-mono">{formatGrams(line.requestedQtyG)}</TableCell>
                  <TableCell dir="ltr" className="text-end font-mono">{formatGrams(line.approvedQtyG)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DetailsDialogSection>
      ) : null}
    </ViewDetailsDialog>
  );
}

function KitchenRequestView({ row, open, onOpenChange }: { row: KitchenRequest; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const { t, dir, language } = useFactoryTranslation();
  const locations = useLocationNames();
  const requestedItems: KitchenRequestItem[] = row.requestedItems?.length
    ? row.requestedItems
    : row.skuSummary.split(",").map((name) => ({ name: name.trim(), requestedGrams: 0 }));

  const info: [string, React.ReactNode][] = [
    [t("kitchenManager.area"), row.areaLocationId ? locations.resolveName(row.areaLocationId) : t("Kitchen not recorded", "المطبخ غير مسجل")],
    [t("Requested by", "طلب بواسطة"), backendValueLabel(row.owner, t)],
    // assignedStaff is filled from the approver, so name it that way.
    [t("Approved by", "اعتمد بواسطة"), row.assignedStaff ?? "—"],
    [t("Request date", "تاريخ الطلب"), <bdi key="created">{formatDateTime(row.createdAt, language)}</bdi>],
    [t("kitchenManager.neededBy"), <bdi key="needed" className={row.overdue ? "font-semibold text-danger" : undefined}>{formatDateTime(row.neededBy, language)}</bdi>],
    [t("Last updated", "آخر تحديث"), <bdi key="updated">{formatDateTime(row.updatedAt, language)}</bdi>],
  ];

  const [exporting, setExporting] = React.useState(false);

  // A pick sheet for the warehouse: what to collect for this kitchen, with an empty column to
  // tick off what was actually picked before it is handed over.
  async function exportPickSheet() {
    setExporting(true);
    try {
      const ref = shortId(row.id, "KR");
      const toPick = (item: KitchenRequestItem) => item.approvedGrams ?? item.requestedGrams;
      const blob = await reportExportApi.xlsx({
        titleEn: `Pick sheet ${ref}`,
        titleAr: `قائمة تجهيز ${ref}`,
        columns: [
          { key: "no", labelEn: "#", labelAr: "#" },
          { key: "item", labelEn: "Item", labelAr: "الصنف" },
          { key: "requested", labelEn: "Requested (g)", labelAr: "المطلوب (جم)" },
          { key: "toPick", labelEn: "To pick (g)", labelAr: "المطلوب تجهيزه (جم)" },
          { key: "picked", labelEn: "Picked (g)", labelAr: "تم تجهيزه (جم)" },
          { key: "kitchen", labelEn: "Kitchen", labelAr: "المطبخ" },
          { key: "neededBy", labelEn: "Needed by", labelAr: "مطلوب بحلول" },
        ],
        rows: [
          ...requestedItems.map((item, index) => [
            String(index + 1),
            item.name,
            String(item.requestedGrams),
            String(toPick(item)),
            "",
            row.areaLocationId ? locations.resolveName(row.areaLocationId) : "",
            formatDateTime(row.neededBy, language),
          ]),
          ["", t("Total", "الإجمالي"), String(row.requestedGrams), String(requestedItems.reduce((sum, item) => sum + toPick(item), 0)), "", "", ""],
        ],
      });
      downloadBlob(blob, `pick-sheet-${ref}.xlsx`);
    } catch {
      notify.error(t("Could not export the pick sheet. Try again.", "تعذر تصدير قائمة التجهيز. حاول مرة أخرى."));
    } finally {
      setExporting(false);
    }
  }

  return (
    <ViewDetailsDialog
      trigger={<TableActionButton label={t(`View ${shortId(row.id, "KR")}`, `عرض ${shortId(row.id, "KR")}`)} tooltip={t("kitchenManager.view")}><ClipboardList className="size-3" /></TableActionButton>}
      open={open}
      onOpenChange={onOpenChange}
      title={t("kitchenManager.requestDetails")}
      description={
        <span className="flex flex-wrap items-center gap-2">
          <bdi className="font-mono">{shortId(row.id, "KR")}</bdi>
          <StatusBadge label={t(requestStatusKey[row.status])} tone={requestTone[row.status]} />
          {row.overdue ? <Badge variant="outline" className={toneBadge.danger}>{t("kitchenManager.overdue")}</Badge> : null}
        </span>
      }
      closeLabel={t("Close request details", "إغلاق تفاصيل الطلب")}
      dir={dir}
      size="xl"
      footer={
        <div className="flex justify-end">
          <Button size="sm" variant="outline" onClick={() => void exportPickSheet()} disabled={exporting || requestedItems.length === 0}>
            <FileSpreadsheet aria-hidden="true" />
            {t("Export pick sheet (Excel)", "تصدير قائمة التجهيز (Excel)")}
          </Button>
        </div>
      }
    >
      <Table layout="content" containerClassName="rounded-xl border border-border [scrollbar-gutter:auto]" className="[&_td:not(:last-child)]:border-e [&_th:not(:last-child)]:border-e">
        <TableHeader>
          <TableRow>
            {info.map(([label]) => <TableHead key={label} className="bg-muted/50 text-xs text-muted-foreground">{label}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            {info.map(([label, value]) => <TableCell key={label}>{value}</TableCell>)}
          </TableRow>
        </TableBody>
      </Table>

      <DetailsDialogSection title={t("Requested items", "الأصناف المطلوبة")} icon={Boxes}>
        <Table layout="content" containerClassName="rounded-xl border border-border [scrollbar-gutter:auto]" className="[&_td:not(:last-child)]:border-e [&_th:not(:last-child)]:border-e">
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 bg-muted/50 text-center text-xs text-muted-foreground">#</TableHead>
              <TableHead className="w-full bg-muted/50 text-xs text-muted-foreground">{t("kitchenManager.sku")}</TableHead>
              <TableHead className="min-w-32 bg-muted/50 text-xs text-muted-foreground">{t("kitchenManager.requested")}</TableHead>
              <TableHead className="min-w-32 bg-muted/50 text-xs text-muted-foreground">{t("kitchenManager.approved")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requestedItems.map((item, index) => (
              <TableRow key={item.id ?? `${row.id}-${index}`}>
                <TableCell className="text-center text-xs text-muted-foreground">{index + 1}</TableCell>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell className="font-mono">{item.requestedGrams > 0 ? formatGrams(item.requestedGrams) : "—"}</TableCell>
                <TableCell className="font-mono">{item.approvedGrams !== undefined ? formatGrams(item.approvedGrams) : "—"}</TableCell>
              </TableRow>
            ))}
            <TableRow className="bg-muted/50 font-semibold">
              <TableCell />
              <TableCell>{t("Total", "الإجمالي")}</TableCell>
              <TableCell className="font-mono">{formatGrams(row.requestedGrams)}</TableCell>
              <TableCell className="font-mono">{row.approvedGrams ? formatGrams(row.approvedGrams) : "—"}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </DetailsDialogSection>

      {row.shortfallReason ? (
        <DetailsDialogSection title={t("kitchenManager.whyThisIsAPartRequest")} icon={FileWarning}>
          <p className="rounded-lg border border-border bg-muted/20 p-3 text-xs text-muted-foreground">{row.shortfallReason}</p>
        </DetailsDialogSection>
      ) : null}

      <KitchenRequestChainSection requestId={row.id} />

      {row.operationalNote ? (
        <DetailsDialogSection title={t("Operational context", "السياق التشغيلي")} icon={FileWarning}>
          <p className="rounded-lg border border-border bg-muted/20 p-3 text-xs text-muted-foreground">{row.operationalNote}</p>
        </DetailsDialogSection>
      ) : null}
    </ViewDetailsDialog>
  );
}

function KitchenHeader({
  title,
  description,
  showRequestActions = false,
  onRequestCreated,
}: {
  title: string;
  description: string;
  showRequestActions?: boolean;
  onRequestCreated?: (requestId: string) => void | Promise<void>;
}) {
  const { t } = useFactoryTranslation();
  return (
    <PageHeader
      icon={ChefHat}
      iconTone="info"
      title={title}
      description={description}
      actions={showRequestActions ? (
        <>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/kitchen/requests">{t("kitchenManager.requestQueue")}</Link>
          </Button>
          <CreateKitchenRequestDialog onCreated={onRequestCreated} />
        </>
      ) : undefined}
    />
  );
}

export function KitchenManagerDashboardPage() {
  const { t, language } = useFactoryTranslation();
  const { can } = useSession();
  const locations = useLocationNames();
  const workspace = useKitchenManagerWorkspace();
  const canSubmit = can({ allOf: ["kitchen_requests.submit"] });

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
        <PageError title={t("kitchenManager.couldnTLoadKitchenWorkspace")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;
  // One Kitchen Manager runs every kitchen, so the dashboard counts every kitchen.
  // The per-kitchen breakdown lives in the Area column and the requests-page filter.
  const allRequests = data.requestQueue;
  const allDeliveries = data.deliveries;
  const allAlerts = data.alerts;

  const pendingRequests = allRequests.filter((row) => row.status === "Pending approval");
  // Approve and dispatch are one action now, so "awaiting inventory issue" only ever
  // catches a request stuck mid-recovery (approved but a subsequent dispatch attempt
  // failed) — "In Transit" means it already left the warehouse, not that it's waiting to.
  const approvedRequests = allRequests.filter(
    (row) => row.status === "Approved" || row.status === "Partially Fulfilled",
  );
  const awaitingReceipt = allDeliveries.filter((row) => row.status === "In transit").length;
  const confirmedDeliveries = allDeliveries.filter(
    (row) => row.status === "Confirmed" || row.status === "Partial",
  ).length;
  // SLA risk is a request sitting unapproved past a full day — a deadline being missed,
  // not a count of every open advisory. Reading it off alert priorities also swept in
  // consumption variances, which are not time-sensitive at all.
  const overdueRequests = data.overdueRequestCount;

  const dashboardKpis = [
    {
      id: "pending",
      icon: ClipboardList,
      label: t("kitchenManager.kpi.pendingRequests"),
      value: String(pendingRequests.length),
      sub: t("kitchenManager.kpi.acrossKitchens", { count: String(data.kitchenCount) }),
      tone: pendingRequests.length ? "warning" as Tone : "success" as Tone,
    },
    {
      id: "approved",
      icon: PackageCheck,
      label: t("kitchenManager.kpi.approvedForDispatch"),
      value: String(approvedRequests.length),
      sub: t("kitchenManager.kpi.awaitingInventoryIssue"),
      tone: approvedRequests.length ? "info" as Tone : "success" as Tone,
    },
    {
      id: "deliveries",
      icon: Truck,
      label: t("kitchenManager.kpi.confirmedDeliveries"),
      value: String(confirmedDeliveries),
      sub: t("kitchenManager.kpi.awaitingReceipt", { count: String(awaitingReceipt) }),
      tone: awaitingReceipt ? "warning" as Tone : "success" as Tone,
    },
    {
      id: "sla",
      icon: Timer,
      label: t("kitchenManager.kpi.slaRisk"),
      value: String(overdueRequests),
      sub: t("kitchenManager.kpi.pendingOver24h"),
      tone: overdueRequests ? "danger" as Tone : "success" as Tone,
    },
  ];

  return (
    <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
      <PageContainer spacing="loose">
        <KitchenHeader
          title={t("kitchenManager.kitchenManagerDashboard")}
          description={t("kitchenManager.dailyControlSurfaceForMainKitchen")}
          showRequestActions={canSubmit}
          onRequestCreated={() => workspace.reload()}
        />

        {allAlerts.length > 0 ? (
          <StatusBanner
            tone="warning"
            title={t(
              `${allAlerts.length} kitchen item${allAlerts.length === 1 ? "" : "s"} need action before the service window`,
              `${allAlerts.length} بند بالمطبخ يحتاج إجراءً قبل نافذة الخدمة`,
            )}
            description={t("kitchenManager.prioritiseGmApprovalFollowUpPartial")}
          />
        ) : null}

        <MiniKpiGrid>
          {dashboardKpis.map((item) => (
            <MiniKpi key={item.id} icon={item.icon} label={item.label} value={item.value} sub={item.sub} tone={item.tone} />
          ))}
        </MiniKpiGrid>

          <SectionCard
            icon={ClipboardList}
            title={t("kitchenManager.activeKitchenRequests")}
            description={t("Demand and approval state across every kitchen.", "حالة الطلب والاعتماد لجميع المطابخ.")}
            contentPadding="bare"
          >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenManager.request")}</TableHead>
                  <TableHead>{t("kitchenManager.area")}</TableHead>
                  <TableHead>{t("kitchenManager.skus")}</TableHead>
                  <TableHead>{t("kitchenManager.requested")}</TableHead>
                  <TableHead>{t("kitchenManager.approved")}</TableHead>
                  <TableHead>{t("kitchenManager.neededBy")}</TableHead>
                  <TableHead>{t("kitchenManager.status")}</TableHead>
                  <TableActionHead actionCount={1}>{t("kitchenManager.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allRequests.length === 0 ? <TableEmptyRow colSpan={8} message={t("kitchenManager.noRequestsMatchTheCurrentFilters")} /> : null}
                {allRequests.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[requestTone[row.status]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id, "KR")}</TableCell>
                    <TableCell>{row.areaLocationId ? locations.resolveName(row.areaLocationId) : t("Kitchen not recorded", "المطبخ غير مسجل")}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{row.skuSummary}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell className="text-xs"><bdi>{formatDateTime(row.neededBy, language)}</bdi></TableCell>
                    <TableCell><StatusBadge label={t(requestStatusKey[row.status])} tone={requestTone[row.status]} /></TableCell>
                    <TableActionCell actionCount={1}>
                      <KitchenRequestView row={row} />
                    </TableActionCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <SectionCard
          icon={Truck}
          title={t("kitchenManager.deliveryReadiness")}
          description={t("Dispatches awaiting confirmation, across every kitchen.", "التسليمات بانتظار التأكيد لجميع المطابخ.")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenManager.ledger")}</TableHead>
                  <TableHead>{t("kitchenManager.request")}</TableHead>
                  <TableHead>{t("kitchenManager.dispatched")}</TableHead>
                  <TableHead>{t("kitchenManager.variance")}</TableHead>
                  <TableHead>{t("kitchenManager.status")}</TableHead>
                  <TableActionHead actionCount={2}>{t("kitchenManager.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allDeliveries.length === 0 ? <TableEmptyRow colSpan={6} message={t("kitchenManager.noDeliveriesNeedConfirmation")} /> : null}
                {allDeliveries.slice(0, 4).map((row) => (
                  <TableRow key={row.id} className={toneRowBg[deliveryTone[row.status]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id, "DLV")}</TableCell>
                    <TableCell className="font-mono text-xs">{shortId(row.requestId, "KR")}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.dispatchedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                    <TableCell><StatusBadge label={t(deliveryStatusKey[row.status])} tone={deliveryTone[row.status]} /></TableCell>
                    <TableActionCell actionCount={2}>
                      <KitchenDeliveryView row={row} />
                      <TableActionButton
                        label={t("kitchenManager.confirm")}
                        disabled={row.status === "Confirmed"}
                        asChild={row.status !== "Confirmed"}
                      >
                        {row.status === "Confirmed" ? (
                          <PackageCheck className="size-3" />
                        ) : (
                          <Link href="/dashboard/kitchen/deliveries"><PackageCheck className="size-3" /></Link>
                        )}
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

/**
 * Which half of the queue is on screen. There is deliberately no "all": a part request and
 * the request it came from are different kinds of work — one is a fresh decision, the other
 * is a shortfall waiting on the warehouse — and mixing them made the queue harder to read
 * than either list on its own.
 */
type OriginFilter = "manual" | "part";

/** Closed states pulled out of the working queue and into their own tab. */
const HISTORY_STATUSES = new Set<KitchenRequestStatus>(["Fulfilled", "Rejected"]);
type LifecycleFilter = "active" | "history";

export function KitchenRequestsPage() {
  const { t, language } = useFactoryTranslation();
  const { can } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const canSubmit = can({ allOf: ["kitchen_requests.submit"] });
  const locations = useLocationNames();
  const workspace = useKitchenManagerWorkspace();
  const [rejecting, setRejecting] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [deciding, setDeciding] = React.useState<string | null>(null);
  const [areaFilter, setAreaFilter] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<"all" | KitchenRequestStatus>("all");
  const [originFilter, setOriginFilter] = React.useState<OriginFilter>("manual");
  const [lifecycleFilter, setLifecycleFilter] = React.useState<LifecycleFilter>("active");

  // The gate mirrors the backend exactly. A Kitchen Manager used to see an Approve button
  // that always answered 403; approval is a GM/IM decision, and rejection stays GM-only.
  const canApprove = can({ roles: ["general_manager", "inventory_manager"] });
  const canReject = can({ roles: ["general_manager"] });

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"], roles: ["general_manager", "kitchen_manager", "inventory_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"], roles: ["general_manager", "kitchen_manager", "inventory_manager"] }}>
        <PageError title={t("kitchenManager.couldnTLoadKitchenRequests")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;
  const kitchenOptions = [...new Set(
    data.requestQueue.map((row) => row.areaLocationId).filter((id): id is string => id !== null),
  )];
  const isPartRequest = (row: KitchenRequest) => row.origin === "Backorder";
  const activeCount = data.requestQueue.filter((row) => !HISTORY_STATUSES.has(row.status)).length;
  const historyCount = data.requestQueue.length - activeCount;
  const lifecycleScoped = data.requestQueue.filter((row) =>
    lifecycleFilter === "history" ? HISTORY_STATUSES.has(row.status) : !HISTORY_STATUSES.has(row.status),
  );
  const partRequestCount = lifecycleScoped.filter(isPartRequest).length;
  const originalRequestCount = lifecycleScoped.length - partRequestCount;
  const tabTotal = originFilter === "part" ? partRequestCount : originalRequestCount;
  const filteredRequests = lifecycleScoped.filter((row) => {
    const matchesArea = areaFilter === "all" || row.areaLocationId === areaFilter;
    const matchesStatus = statusFilter === "all" || row.status === statusFilter;
    const matchesOrigin = originFilter === "part" ? isPartRequest(row) : !isPartRequest(row);
    return matchesArea && matchesStatus && matchesOrigin;
  });
  const linkedRequestId = searchParams.get("request");
  const linkedRequest = data.requestQueue.find((row) => row.id === linkedRequestId) ?? null;
  // The URL also changes when a row is opened by hand, so narrow the table only when the
  // linked request is not already on screen (a notification link into another tab).
  const displayedRequests = linkedRequest && !filteredRequests.includes(linkedRequest) ? [linkedRequest] : filteredRequests;

  function setLinkedRequest(requestId: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (requestId) next.set("request", requestId);
    else next.delete("request");
    router.replace(next.size ? `${pathname}?${next.toString()}` : pathname, { scroll: false });
  }

  return (
    <ProtectedRoute check={{ allOf: ["kitchen_requests.read"], roles: ["general_manager", "kitchen_manager", "inventory_manager"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("kitchenManager.kitchenRequestQueue")}
          description={t("kitchenManager.trackRequestLifecycleFromDraftTo")}
          showRequestActions={canSubmit}
          onRequestCreated={() => workspace.reload()}
        />
        {workspace.actionError ? (
          <StatusBanner tone="danger" title={t("Decision failed", "فشل القرار")} description={workspace.actionError} />
        ) : null}
        <KitchenDecisionDialog
          // Remount per request: a fresh decision starts from a fresh dialog, with no reason
          // text or custom quantities carried over from the last one.
          key={deciding ?? "none"}
          requestId={deciding}
          onOpenChange={(open) => {
            if (!open) setDeciding(null);
          }}
          onDecided={() => workspace.reload()}
        />
        <ConfirmDialog
          open={rejecting !== null}
          onOpenChange={(open) => {
            if (!open) {
              setRejecting(null);
              setRejectReason("");
            }
          }}
          title={t(
            `Reject request ${shortId(rejecting, "KR")}`,
            `رفض الطلب ${shortId(rejecting, "KR")}`,
          )}
          description={t(
            "A rejection reason is required and is recorded in the audit trail.",
            "سبب الرفض مطلوب ويُسجل في سجل التدقيق.",
          )}
          confirmLabel={t("Confirm rejection", "تأكيد الرفض")}
          cancelLabel={t("kitchenManager.cancel")}
          variant="destructive"
          onConfirm={async () => {
            const reason = rejectReason.trim();
            // Thrown here rather than gated on a disabled button: ConfirmDialog surfaces
            // the message inline, so the requirement is stated instead of silently blocking.
            if (!rejecting || !reason) {
              throw new Error(t("A rejection reason is required.", "سبب الرفض مطلوب."));
            }
            await workspace.rejectRequest(rejecting, reason);
            setRejecting(null);
            setRejectReason("");
          }}
        >
          <FieldBlock label={t("Rejection reason", "سبب الرفض")} required>
            <Textarea
              className="min-h-24"
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder={t("Why is this request being rejected?", "لماذا يتم رفض هذا الطلب؟")}
            />
          </FieldBlock>
        </ConfirmDialog>
        {/*
          Active vs History is its own tab row, above the origin split: closed requests
          (Fulfilled/Rejected) cluttered the working queue with nothing left to act on, so
          they get pulled into their own view rather than another status to filter past.
        */}
        <Tabs
          value={lifecycleFilter}
          onValueChange={(value) => {
            setLifecycleFilter(value as LifecycleFilter);
            setStatusFilter("all");
          }}
        >
          <TabsList aria-label={t("kitchenManager.lifecycleScope")}>
            <TabsTrigger value="active">
              {t("kitchenManager.activeRequestsWithCount", { count: String(activeCount) })}
            </TabsTrigger>
            <TabsTrigger value="history">
              {t("kitchenManager.historyRequestsWithCount", { count: String(historyCount) })}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/*
          Sits above the card, not inside its filter row: this splits the queue into two
          lists rather than narrowing one, so it reads as a view switch and not as another
          filter stacked alongside area and status.
        */}
        <Tabs value={originFilter} onValueChange={(value) => setOriginFilter(value as OriginFilter)}>
          <TabsList aria-label={t("kitchenManager.requestType")}>
            <TabsTrigger value="manual">
              {t("kitchenManager.originalRequestsWithCount", { count: String(originalRequestCount) })}
            </TabsTrigger>
            <TabsTrigger value="part">
              {t("kitchenManager.partRequestsWithCount", { count: String(partRequestCount) })}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <SectionCard
          icon={ClipboardList}
          title={t("kitchenManager.requests")}
          description={t("kitchenManager.roleSeparatedRequestOwnershipForMain")}
          headerActions={
            <CardHeaderFilters
              columns={2}
              aria-label={t("Request filters", "عوامل تصفية الطلبات")}
            >
              <div className="w-full min-w-0 space-y-1.5">
                <Label className="block text-start text-xs">{t("kitchenManager.area")}</Label>
                <Select
                  value={areaFilter}
                  onValueChange={setAreaFilter}
                >
                  <SelectTrigger className="bg-background" aria-label={t("kitchenManager.area")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="all">{t("kitchenManager.all")}</SelectItem>
                    {kitchenOptions.map((id) => (
                      <SelectItem key={id} value={id}>{locations.resolveName(id)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full min-w-0 space-y-1.5">
                <Label className="block text-start text-xs">{t("kitchenManager.status")}</Label>
                <Select
                  value={statusFilter}
                  onValueChange={(value) => setStatusFilter(value as "all" | KitchenRequestStatus)}
                >
                  <SelectTrigger className="bg-background" aria-label={t("kitchenManager.status")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="all">{t("kitchenManager.all")}</SelectItem>
                    {(lifecycleFilter === "history"
                      ? (["Fulfilled", "Rejected"] as const)
                      : (["Pending approval", "Awaiting stock", "Approved", "Partially Fulfilled", "In Transit", "Discrepancy Review"] as const)
                    ).map((status) => (
                      <SelectItem key={status} value={status}>{t(requestStatusKey[status])}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeaderFilters>
          }
          contentPadding="bare"
        >
          {/*
            Counted against the active tab, not the whole queue: with the list split in two,
            "3 of 11" would compare against rows the tab is not showing at all.
          */}
          <p className="sr-only" role="status" aria-live="polite">
            {t(
              `Showing ${filteredRequests.length} of ${tabTotal} requests.`,
              `عرض ${filteredRequests.length} من أصل ${tabTotal} طلبات.`,
            )}
          </p>
          <DataTableScroll
            divider
            printable
            title={t("Kitchen Requests", "طلبات المطبخ")}
            filterSummary={t(
              `Area: ${areaFilter === "all" ? "All" : locations.resolveName(areaFilter)} · Status: ${statusFilter === "all" ? "All" : t(requestStatusKey[statusFilter])} · ${lifecycleFilter === "history" ? "History" : "Active"}`,
              `المنطقة: ${areaFilter === "all" ? "الكل" : locations.resolveName(areaFilter)} · الحالة: ${statusFilter === "all" ? "الكل" : t(requestStatusKey[statusFilter])} · ${lifecycleFilter === "history" ? "سجل" : "نشط"}`,
            )}
            totals={t(
              `${displayedRequests.length} requests · ${formatGrams(displayedRequests.reduce((sum, row) => sum + row.requestedGrams, 0))} requested`,
              `${displayedRequests.length} طلب · ${formatGrams(displayedRequests.reduce((sum, row) => sum + row.requestedGrams, 0))} مطلوب`,
            )}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenManager.area")}</TableHead>
                  <TableHead>{t("kitchenManager.requested")}</TableHead>
                  <TableHead>{t("kitchenManager.approved")}</TableHead>
                  <TableHead>{t("Request date", "تاريخ الطلب")}</TableHead>
                  <TableHead>{t("kitchenManager.status")}</TableHead>
                  <TableActionHead actionCount={3}>{t("kitchenManager.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedRequests.length === 0 ? <TableEmptyRow colSpan={6} message={t("kitchenManager.noRequestsMatchTheCurrentFilters")} /> : null}
                {displayedRequests.map((row) => (
                  <TableRow
                    key={row.id}
                    data-request-area={row.areaLocationId ?? "unassigned"}
                    data-request-status={row.status}
                    data-request-origin={row.origin ?? "Manual"}
                  >
                    <TableCell className="ps-4 font-medium">
                      {row.areaLocationId ? locations.resolveName(row.areaLocationId) : t("Kitchen not recorded", "المطبخ غير مسجل")}
                      {row.parentRequestId ? (
                        <span className="mt-0.5 block font-normal text-[11px] text-muted-foreground">
                          {t("kitchenManager.partOf", { ref: shortId(row.parentRequestId, "KR") })}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground"><bdi>{formatDateTime(row.createdAt, language)}</bdi></TableCell>
                    {/*
                      Secondary badges sit under the status rather than beside it: the column
                      is sized for one badge, and a second one on the same line gets clipped
                      mid-word — which is worse than not showing it at all.
                    */}
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge label={t(requestStatusKey[row.status])} tone={requestTone[row.status]} />
                        {row.openPartRequestCount ? (
                          <Badge variant="outline" className={toneBadge.info}>
                            {t("kitchenManager.openPartRequests", { count: String(row.openPartRequestCount) })}
                          </Badge>
                        ) : null}
                        {row.overdue ? (
                          <Badge variant="outline" className={toneBadge.danger}>
                            {t("kitchenManager.overdue")}
                          </Badge>
                        ) : null}
                      </div>
                      {row.status === "Awaiting stock" ? (
                        // TableCell is whitespace-nowrap, so the explainer has to opt back
                        // into wrapping and cap its own width or it just runs off the column.
                        <p className="mt-1 max-w-56 text-[11px] whitespace-normal text-muted-foreground">
                          {t("kitchenManager.awaitingStockExplainer")}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableActionCell actionCount={3}>
                      <KitchenRequestView
                        row={row}
                        open={linkedRequestId === row.id}
                        onOpenChange={(open) => setLinkedRequest(open ? row.id : null)}
                      />
                      {canApprove ? (
                        <TableActionButton
                          label={t(`Decide ${shortId(row.id, "KR")}`, `اتخاذ قرار ${shortId(row.id, "KR")}`)}
                          tooltip={t("kitchenManager.decideTooltip")}
                          variant="default"
                          disabled={row.status !== "Pending approval" || workspace.confirming === row.id}
                          onClick={() => setDeciding(row.id)}
                        >
                          <CheckCircle2 className="size-3" />
                        </TableActionButton>
                      ) : null}
                      {canReject ? (
                        <TableActionButton
                          label={t(`Reject ${shortId(row.id, "KR")}`, `رفض ${shortId(row.id, "KR")}`)}
                          tooltip={t("Reject with reason", "رفض مع ذكر السبب")}
                          variant="destructive"
                          disabled={row.status !== "Pending approval" || workspace.confirming === row.id}
                          onClick={() => setRejecting(row.id)}
                        >
                          <XCircle className="size-3" />
                        </TableActionButton>
                      ) : null}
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

export function KitchenDeliveriesPage() {
  const { t, language } = useFactoryTranslation();
  const { can } = useSession();
  const canReceive = can({ allOf: ["kitchen_requests.receive"] });
  const canReport = can({ allOf: ["kitchen_requests.discrepancies.report"] });
  const locations = useLocationNames();
  const workspace = useKitchenManagerWorkspace();
  const [reportFor, setReportFor] = React.useState<string | null>(null);
  const [reportNotes, setReportNotes] = React.useState("");
  const [reportCostImpact, setReportCostImpact] = React.useState("");
  const [reportFiles, setReportFiles] = React.useState<File[]>([]);
  const [reportSubmitted, setReportSubmitted] = React.useState<string | null>(null);
  // Lets a Kitchen Manager who already sees a shortfall attach the reason to the
  // same confirm action, instead of a mandatory separate report once the request
  // lands in discrepancy review.
  const [confirmNoteFor, setConfirmNoteFor] = React.useState<string | null>(null);
  const [confirmNotes, setConfirmNotes] = React.useState("");
  const [confirmCostImpact, setConfirmCostImpact] = React.useState("");
  const [confirmFiles, setConfirmFiles] = React.useState<File[]>([]);
  const [deliverySearch, setDeliverySearch] = React.useState("");
  const [deliveryStatus, setDeliveryStatus] = React.useState<"all" | KitchenDeliveryStatus>("all");
  const [deliveryArea, setDeliveryArea] = React.useState<string>("all");

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
        <PageError title={t("kitchenManager.couldnTLoadDeliveries")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;
  const query = deliverySearch.trim().toLowerCase();
  const visibleDeliveries = data.deliveries.filter((row) =>
    (deliveryStatus === "all" || row.status === deliveryStatus)
    && (deliveryArea === "all" || row.areaLocationId === deliveryArea)
    && (!query
      || shortId(row.requestId, "KR").toLowerCase().includes(query)
      || (row.lines ?? []).some((line) => line.itemName.toLowerCase().includes(query))));

  return (
    <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("kitchenManager.deliveryConfirmation")}
          description={t("kitchenManager.confirmDispatchedQuantitiesRecordVariancesAnd")}
        />
        <StatusBanner
          tone="info"
          title={t("kitchenManager.deliveryAcceptanceStep")}
          description={t("kitchenManager.acceptedQuantitiesEnterKitchenStorage")}
        />
        {workspace.actionError ? (
          <StatusBanner
            tone="danger"
            title={t("kitchenManager.couldnTLoadDeliveries")}
            description={workspace.actionError}
          />
        ) : null}
        <SectionCard
          icon={Truck}
          title={t("kitchenManager.inboundDispatches")}
          description={t("kitchenManager.kitchenSideAcknowledgementOfInventoryDispatches")}
          contentPadding="bare"
          headerActions={
            <CardHeaderFilters columns={3} aria-label={t("Delivery filters", "عوامل تصفية الصرفيات")}>
              <div className="w-full min-w-0 space-y-1.5">
                <Label className="block text-start text-xs">{t("Search", "بحث")}</Label>
                <div className="relative">
                  <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    type="search"
                    className="bg-background ps-9"
                    value={deliverySearch}
                    onChange={(event) => setDeliverySearch(event.target.value)}
                    placeholder={t("Request number or item", "رقم الطلب أو الصنف")}
                    aria-label={t("Search deliveries", "البحث في الصرفيات")}
                  />
                </div>
              </div>
              <div className="w-full min-w-0 space-y-1.5">
                <Label className="block text-start text-xs">{t("kitchenManager.area")}</Label>
                <Select value={deliveryArea} onValueChange={setDeliveryArea}>
                  <SelectTrigger className="bg-background" aria-label={t("kitchenManager.area")}><SelectValue /></SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="all">{t("kitchenManager.all")}</SelectItem>
                    {[...new Set(data.deliveries.map((row) => row.areaLocationId).filter((id): id is string => id !== null))].map((id) => (
                      <SelectItem key={id} value={id}>{locations.resolveName(id)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full min-w-0 space-y-1.5">
                <Label className="block text-start text-xs">{t("kitchenManager.status")}</Label>
                <Select value={deliveryStatus} onValueChange={(value) => setDeliveryStatus(value as "all" | KitchenDeliveryStatus)}>
                  <SelectTrigger className="bg-background" aria-label={t("kitchenManager.status")}><SelectValue /></SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="all">{t("kitchenManager.all")}</SelectItem>
                    {(["In transit", "Partial", "Exception", "Confirmed"] as const).map((status) => (
                      <SelectItem key={status} value={status}>{t(deliveryStatusKey[status])}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeaderFilters>
          }
        >
          <div className="space-y-3 p-4">
            {data.deliveries.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t("No deliveries on the way to the kitchen.", "لا توجد صرفيات في الطريق إلى المطبخ.")}</p>
            ) : visibleDeliveries.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t("No deliveries match the search or filters.", "لا توجد صرفيات تطابق البحث أو الفلاتر.")}</p>
            ) : null}
            <p className="sr-only" role="status" aria-live="polite">
              {t(`Showing ${visibleDeliveries.length} of ${data.deliveries.length} deliveries.`, `عرض ${visibleDeliveries.length} من ${data.deliveries.length} صرفية.`)}
            </p>
            {/* Deliveries waiting for the kitchen come first; confirmed ones shrink to one line. */}
            {visibleDeliveries.sort((a, b) => Number(a.status !== "In transit") - Number(b.status !== "In transit")).map((row) => {
              const pending = row.status === "In transit";
              const lines = row.lines ?? [];
              const receivedOf = (line: KitchenDeliveryLine) => {
                const value = Number(workspace.receivedQtyByLineId[line.id] ?? line.approvedQtyG);
                return Number.isFinite(value) ? value : 0;
              };
              const received = pending ? lines.reduce((sum, line) => sum + receivedOf(line), 0) : row.receivedGrams;
              const difference = received - row.dispatchedGrams;
              const confirm = () => {
                const note = confirmNoteFor === row.requestId
                  ? { notes: confirmNotes.trim(), costImpact: confirmCostImpact ? Number(confirmCostImpact) : null, files: confirmFiles }
                  : undefined;
                void workspace.confirmDelivery(row.requestId, note).then(() => {
                  if (confirmNoteFor === row.requestId) {
                    setConfirmNoteFor(null);
                    setConfirmNotes("");
                    setConfirmCostImpact("");
                    setConfirmFiles([]);
                  }
                });
              };

              return (
                <article key={row.id} className="overflow-hidden rounded-xl border border-border bg-card">
                  <header className="grid items-center gap-x-8 gap-y-3 bg-muted/40 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-foreground">
                          {t("Request", "طلب")} <bdi className="font-mono">{shortId(row.requestId, "KR")}</bdi>
                        </h3>
                        <StatusBadge label={t(deliveryStatusKey[row.status])} tone={deliveryTone[row.status]} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {locations.resolveName(row.areaLocationId)} · <bdi>{formatDateTime(row.updatedAt, language)}</bdi>
                      </p>
                    </div>
                    <dl className="grid grid-cols-3 gap-x-10 text-xs [&>div]:min-w-24">
                      <div>
                        <dt className="text-muted-foreground">{t("kitchenManager.dispatched")}</dt>
                        <dd dir="ltr" className="mt-0.5 text-end font-mono text-sm font-semibold">{formatGrams(row.dispatchedGrams)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">{t("kitchenManager.received")}</dt>
                        <dd dir="ltr" className="mt-0.5 text-end font-mono text-sm font-semibold">{formatGrams(received)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">{t("kitchenManager.variance")}</dt>
                        <dd dir="ltr" className={`mt-0.5 text-end font-mono text-sm font-semibold ${difference < 0 ? "text-danger" : "text-muted-foreground"}`}>
                          {formatGrams(difference)}
                        </dd>
                      </div>
                    </dl>
                    {/* Divider keeps the view action from reading as part of the numbers. */}
                    <div className="flex justify-end sm:border-s sm:border-border sm:ps-6">
                      <KitchenDeliveryView row={row} />
                    </div>
                  </header>

                  {pending && lines.length ? (
                    <div className="border-t border-border">
                      <Table layout="content" containerClassName="[scrollbar-gutter:auto]" className="[&_td:not(:last-child)]:border-e [&_th:not(:last-child)]:border-e">
                        <TableHeader className="static">
                          <TableRow>
                            <TableHead className="w-12 text-center text-xs text-muted-foreground">#</TableHead>
                            <TableHead className="w-full text-xs text-muted-foreground">{t("kitchenManager.sku")}</TableHead>
                            <TableHead className="min-w-44 text-xs text-muted-foreground">{t("kitchenManager.dispatched")}</TableHead>
                            <TableHead className="min-w-52 text-xs text-muted-foreground">{t("kitchenManager.received")}</TableHead>
                            <TableHead className="min-w-44 text-xs text-muted-foreground">{t("kitchenManager.variance")}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {lines.map((line, index) => {
                            const variance = receivedOf(line) - line.approvedQtyG;
                            return (
                              <TableRow key={line.id} className={variance < 0 ? "bg-danger/[0.04]" : undefined}>
                                <TableCell className="text-center text-xs text-muted-foreground">{index + 1}</TableCell>
                                <TableCell className="font-medium">{line.itemName}</TableCell>
                                <TableCell dir="ltr" className="text-end font-mono">{formatGrams(line.approvedQtyG)}</TableCell>
                                <TableCell>
                                  <Input
                                    type="number"
                                    min="0"
                                    step="1"
                                    dir="ltr"
                                    disabled={!canReceive}
                                    aria-label={t(`Received ${line.itemName}`, `المستلم من ${line.itemName}`)}
                                    className="h-8 w-36 font-mono"
                                    value={workspace.receivedQtyByLineId[line.id] ?? String(line.approvedQtyG)}
                                    onChange={(event) => workspace.updateReceivedQty(line.id, event.target.value)}
                                  />
                                </TableCell>
                                <TableCell dir="ltr" className={`text-end font-mono ${variance < 0 ? "font-semibold text-danger" : "text-muted-foreground"}`}>
                                  {variance === 0 ? "—" : formatGrams(variance)}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  ) : null}

                  {pending && canReceive ? (
                    <footer className="space-y-3 border-t border-border px-4 py-3">
                      {confirmNoteFor === row.requestId ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <FieldBlock label={t("If there's a shortfall, what happened", "إن وُجد نقص، ماذا حدث")} className="sm:col-span-2">
                            <Textarea className="min-h-16" value={confirmNotes} onChange={(event) => setConfirmNotes(event.target.value)} placeholder={t("Describe the variance, damaged items, or missing quantities.", "صف الفرق أو الأصناف التالفة أو الكميات الناقصة.")} />
                          </FieldBlock>
                          <FieldBlock label={t("Cost impact (EGP)", "أثر التكلفة (جنيه)")}>
                            <Input type="number" min="0" step="0.01" dir="ltr" value={confirmCostImpact} onChange={(event) => setConfirmCostImpact(event.target.value)} />
                          </FieldBlock>
                          <FieldBlock label={t("Photos", "الصور")}>
                            <Input type="file" aria-label={t("Photos", "الصور")} accept="image/*" multiple onChange={(event) => setConfirmFiles(Array.from(event.target.files ?? []))} />
                          </FieldBlock>
                        </div>
                      ) : null}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (confirmNoteFor === row.requestId) {
                              setConfirmNoteFor(null); setConfirmNotes(""); setConfirmCostImpact(""); setConfirmFiles([]);
                            } else {
                              setConfirmNoteFor(row.requestId);
                            }
                          }}
                        >
                          <FileWarning className="size-3.5" />
                          {confirmNoteFor === row.requestId
                            ? t("Remove the note", "إلغاء الملاحظة")
                            : t("Note a discrepancy (optional)", "تسجيل ملاحظة تباين (اختياري)")}
                        </Button>
                        <Button size="sm" disabled={workspace.confirming === row.requestId} onClick={confirm}>
                          <PackageCheck className="size-3.5" />
                          {difference < 0
                            ? t(`Confirm receipt (short ${formatGrams(-difference)})`, `تأكيد الاستلام (نقص ${formatGrams(-difference)})`)
                            : t("Confirm receipt", "تأكيد الاستلام")}
                        </Button>
                      </div>
                    </footer>
                  ) : null}
                </article>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard
          icon={FileWarning}
          title={t("Discrepancy reports", "تقارير التباين")}
          description={t(
            "Deliveries with a receipt variance require a discrepancy report with photos and cost impact before GM closure.",
            "التسليمات التي بها فرق استلام تتطلب تقرير تباين مع صور وأثر التكلفة قبل إغلاق المدير العام.",
          )}
        >
          {reportSubmitted ? (
            <StatusBanner
              tone="success"
              title={t("Discrepancy report submitted", "تم إرسال تقرير التباين")}
              description={t(`Report for request ${reportSubmitted} was recorded and sent for GM review.`, `تم تسجيل تقرير الطلب ${reportSubmitted} وإرساله لمراجعة المدير العام.`)}
            />
          ) : null}
          {(workspace.data?.discrepancies ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No deliveries are in discrepancy review.", "لا توجد تسليمات قيد مراجعة التباين.")}</p>
          ) : null}
          <div className="space-y-3">
            {(workspace.data?.discrepancies ?? []).map((row) => (
              <div key={row.requestId} className="rounded-md border border-border/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold">{row.requestId}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("Dispatched", "المرسل")}: <span dir="ltr">{formatGrams(row.dispatchedGrams)}</span> / {formatDateTime(row.updatedAt)}
                    </p>
                  </div>
                  {!canReport || reportFor === row.requestId ? null : (
                    <Button size="sm" variant="outline" onClick={() => { setReportFor(row.requestId); setReportNotes(""); setReportCostImpact(""); setReportFiles([]); setReportSubmitted(null); }}>
                      <FileWarning className="size-3.5" />
                      {t("Report discrepancy", "الإبلاغ عن تباين")}
                    </Button>
                  )}
                </div>
                {reportFor === row.requestId ? (
                  <div className="mt-3 space-y-3">
                    <FieldBlock label={t("What happened", "ماذا حدث")} required>
                      <Textarea className="min-h-20" value={reportNotes} onChange={(event) => setReportNotes(event.target.value)} placeholder={t("Describe the variance, damaged items, or missing quantities.", "صف الفرق أو الأصناف التالفة أو الكميات الناقصة.")} />
                    </FieldBlock>
                    <FieldBlock label={t("Cost impact (EGP)", "أثر التكلفة (جنيه)")}>
                      <Input type="number" min="0" step="0.01" dir="ltr" value={reportCostImpact} onChange={(event) => setReportCostImpact(event.target.value)} />
                    </FieldBlock>
                    <FieldBlock label={t("Photos", "الصور")} required>
                      <Input
                        type="file"
                        aria-label={t("Photos", "الصور")}
                        accept="image/*"
                        multiple
                        onChange={(event) => setReportFiles(Array.from(event.target.files ?? []))}
                      />
                      {reportFiles.length === 0 ? (
                        <p role="alert" className="mt-1 text-xs font-medium text-destructive">
                          {t("At least one photo is required.", "مطلوب صورة واحدة على الأقل.")}
                        </p>
                      ) : null}
                    </FieldBlock>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={!reportNotes.trim() || reportFiles.length === 0 || workspace.confirming === row.requestId}
                        onClick={() => {
                          void workspace
                            .submitDiscrepancyReport(row.requestId, reportNotes.trim(), reportCostImpact ? Number(reportCostImpact) : null, reportFiles)
                            .then((ok) => {
                              if (ok) {
                                setReportSubmitted(row.requestId);
                                setReportFor(null);
                              }
                            });
                        }}
                      >
                        <Send className="size-3.5" />
                        {t("Submit discrepancy report", "إرسال تقرير التباين")}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setReportFor(null)}>{t("kitchenManager.cancel")}</Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function KitchenConsumptionPage() {
  const { t } = useFactoryTranslation();
  const locations = useLocationNames();
  const workspace = useKitchenManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
        <PageError title={t("kitchenManager.couldnTLoadConsumption")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("kitchenManager.kitchenConsumptionMonitoring")}
          description={t("kitchenManager.comparePlannedVersusActualUsageBy")}
        />
        <SectionCard
          icon={PackageCheck}
          title={t("kitchenManager.consumptionVariance")}
          description={t("kitchenManager.supportsOperationalReviewWithoutDirectlyChanging")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenManager.record")}</TableHead>
                  <TableHead>{t("kitchenManager.area")}</TableHead>
                  <TableHead>{t("kitchenManager.sku")}</TableHead>
                  <TableHead>{t("kitchenManager.batch")}</TableHead>
                  <TableHead>{t("kitchenManager.planned")}</TableHead>
                  <TableHead>{t("kitchenManager.actual")}</TableHead>
                  <TableHead>{t("kitchenManager.variance")}</TableHead>
                  <TableHead>{t("kitchenManager.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.consumption.map((row) => {
                  const tone: Tone = row.status === "On plan" ? "success" : row.status === "Over plan" ? "danger" : "warning";
                  return (
                    <TableRow key={row.id} className={toneRowBg[tone]}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id, "CON")}</TableCell>
                      <TableCell>{locations.resolveName(row.areaLocationId)}</TableCell>
                      <TableCell>{row.sku}</TableCell>
                      <TableCell className="font-mono text-xs">{row.batch}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.plannedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.actualGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                      <TableCell><StatusBadge label={t(consumptionStatusKey[row.status])} tone={tone} /></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function KitchenAlertsPage() {
  const { t } = useFactoryTranslation();
  const locations = useLocationNames();
  const workspace = useKitchenManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
        <PageError title={t("kitchenManager.couldnTLoadKitchenAlerts")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;
  // The queue is already sorted by priority, so the head of it is the banner.
  const topAlert = data.alerts.find((row) => row.priority === "Critical") ?? data.alerts[0];

  return (
    <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("kitchenManager.kitchenAlerts")}
          description={t("kitchenManager.exceptionsBlockedRequestsVarianceNotesAnd")}
        />
        {topAlert ? (
          <StatusBanner
            tone="danger"
            title={topAlert.title}
            description={t(
              `${topAlert.linkedRecord} — owner: ${topAlert.owner}`,
              `${topAlert.linkedRecord} — المسؤول: ${topAlert.owner}`,
            )}
          />
        ) : null}
        <SectionCard
          icon={AlertTriangle}
          title={t("kitchenManager.alertQueue")}
          description={t("kitchenManager.prioritisedKitchenSideOperationalExceptions")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenManager.alert")}</TableHead>
                  <TableHead>{t("kitchenManager.area")}</TableHead>
                  <TableHead>{t("kitchenManager.title")}</TableHead>
                  <TableHead>{t("kitchenManager.owner")}</TableHead>
                  <TableHead>{t("kitchenManager.age")}</TableHead>
                  <TableHead>{t("kitchenManager.linkedRecord")}</TableHead>
                  <TableActionHead actionCount={1}>{t("kitchenManager.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.alerts.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[priorityTone[row.priority]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id, "ALR")}</TableCell>
                    <TableCell>{locations.resolveName(row.areaLocationId)}</TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell className="font-mono text-xs">{row.age}</TableCell>
                    <TableCell className="font-mono text-xs">{row.linkedRecord}</TableCell>
                    <TableActionCell actionCount={1}>
                      <TableActionButton label={t("kitchenManager.review")} asChild>
                        <Link href="/dashboard/kitchen/requests"><FileWarning className="size-3" /></Link>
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
