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
  FileWarning,
  PackageCheck,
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
import { formatDateTime, formatGrams, shortId, toneBadge, toneRowBg, useFactoryTranslation,
  useLocationNames, type Tone } from "@/lib";
import { useKitchenManagerWorkspace } from "../application/use-kitchen-manager-workspace";
import { CreateKitchenRequestDialog } from "./create-kitchen-request-dialog";
import type {
  KitchenAlertPriority,
  KitchenConsumption,
  KitchenDelivery,
  KitchenDeliveryStatus,
  KitchenRequest,
  KitchenRequestItem,
  KitchenRequestStatus,
} from "../domain/types";

const requestStatusKey: Record<KitchenRequestStatus, string> = {
  Draft: "kitchenManager.requestStatus.draft",
  "Pending GM Approval": "kitchenManager.requestStatus.pendingGmApproval",
  Approved: "kitchenManager.requestStatus.approved",
  "Partially Fulfilled": "kitchenManager.requestStatus.partiallyFulfilled",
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
  "Pending GM Approval": "warning",
  Approved: "info",
  "Partially Fulfilled": "warning",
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
  const { t, dir } = useFactoryTranslation();
  const locations = useLocationNames();

  return (
    <ViewDetailsDialog
      trigger={<TableActionButton label={t("kitchenManager.view")}><PackageCheck className="size-3" /></TableActionButton>}
      title={t("kitchenManager.deliveryConfirmation")}
      description={shortId(row.id, "DLV")}
      closeLabel={t("Close details", "إغلاق التفاصيل")}
      dir={dir}
    >
      <DetailsDialogGrid>
        <DetailsDialogItem label={t("kitchenManager.ledger")} value={shortId(row.id, "DLV")} />
        <DetailsDialogItem label={t("kitchenManager.request")} value={shortId(row.requestId, "KR")} />
        <DetailsDialogItem label={t("kitchenManager.area")} value={locations.resolveName(row.areaLocationId)} />
        <DetailsDialogItem label={t("kitchenManager.status")} value={t(deliveryStatusKey[row.status])} />
        <DetailsDialogItem label={t("kitchenManager.dispatched")} value={formatGrams(row.dispatchedGrams)} />
        <DetailsDialogItem label={t("kitchenManager.received")} value={formatGrams(row.receivedGrams)} />
        <DetailsDialogItem label={t("kitchenManager.variance")} value={formatGrams(row.varianceGrams)} />
        <DetailsDialogItem label={t("Last update", "آخر تحديث")} value={formatDateTime(row.updatedAt)} />
        <DetailsDialogItem wide label={t("kitchenManager.note")} value={row.driverNote || t("Not available", "غير متاح")} />
      </DetailsDialogGrid>
      {row.lines?.length ? (
        <DetailsDialogSection title={t("Line details", "تفاصيل البنود")} icon={Boxes}>
          <div className="space-y-2">
            {row.lines.map((line) => (
              <div key={line.id} className="rounded-lg border border-border bg-muted/20 p-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono font-medium text-foreground">{line.itemId}</span>
                  <span className="text-muted-foreground">{shortId(line.id)}</span>
                </div>
                <p className="mt-1 text-muted-foreground">{t("Requested", "المطلوب")}: {formatGrams(line.requestedQtyG)} · {t("kitchenManager.dispatched")}: {formatGrams(line.approvedQtyG)}</p>
              </div>
            ))}
          </div>
        </DetailsDialogSection>
      ) : null}
    </ViewDetailsDialog>
  );
}

function KitchenRequestView({ row, open, onOpenChange }: { row: KitchenRequest; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const { t, dir } = useFactoryTranslation();
  const locations = useLocationNames();
  const requestedItems: KitchenRequestItem[] = row.requestedItems?.length
    ? row.requestedItems
    : row.skuSummary.split(",").map((name) => ({ name: name.trim(), requestedGrams: 0 }));

  return (
    <ViewDetailsDialog
      trigger={<TableActionButton label={t(`View ${shortId(row.id, "KR")}`, `عرض ${shortId(row.id, "KR")}`)} tooltip={t("kitchenManager.view")}><ClipboardList className="size-3" /></TableActionButton>}
      open={open}
      onOpenChange={onOpenChange}
      title={t("kitchenManager.requestDetails")}
      description={shortId(row.id, "KR")}
      closeLabel={t("Close request details", "إغلاق تفاصيل الطلب")}
      dir={dir}
    >
      <DetailsDialogGrid>
        <DetailsDialogItem label={t("kitchenManager.status")} value={<StatusBadge label={t(requestStatusKey[row.status])} tone={requestTone[row.status]} />} />
        <DetailsDialogItem label={t("kitchenManager.area")} value={locations.resolveName(row.areaLocationId)} />
        <DetailsDialogItem label={t("kitchenManager.station")} value={row.station} />
        <DetailsDialogItem label={t("kitchenManager.owner")} value={row.owner} />
        <DetailsDialogItem label={t("Assigned staff", "الموظف المكلّف")} value={row.assignedStaff ?? t("Not assigned", "غير مكلّف")} />
        <DetailsDialogItem label={t("kitchenManager.requested")} value={formatGrams(row.requestedGrams)} />
        <DetailsDialogItem label={t("kitchenManager.approved")} value={row.approvedGrams ? formatGrams(row.approvedGrams) : "—"} />
        <DetailsDialogItem label={t("Created at", "تاريخ الإنشاء")} value={formatDateTime(row.createdAt)} />
        <DetailsDialogItem label={t("Last updated", "آخر تحديث")} value={formatDateTime(row.updatedAt)} />
        <DetailsDialogItem wide label={t("kitchenManager.neededBy")} value={row.neededBy} />
      </DetailsDialogGrid>

      <DetailsDialogSection title={t("Requested items", "الأصناف المطلوبة")} icon={Boxes}>
        <div className="space-y-2">
          {requestedItems.map((item, index) => (
            <div key={item.id ?? `${row.id}-${index}`} className="rounded-lg border border-border bg-muted/20 p-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{item.name}</p>
                  {item.id ? <p className="mt-0.5 font-mono text-muted-foreground">{shortId(item.id)}</p> : null}
                </div>
                {item.requestedGrams > 0 ? (
                  <div className="text-end text-muted-foreground">
                    <p>{t("kitchenManager.requested")}: <span className="font-mono text-foreground">{formatGrams(item.requestedGrams)}</span></p>
                    {item.approvedGrams !== undefined ? <p>{t("kitchenManager.approved")}: <span className="font-mono text-foreground">{formatGrams(item.approvedGrams)}</span></p> : null}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </DetailsDialogSection>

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
  const { t } = useFactoryTranslation();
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

  const pendingRequests = allRequests.filter((row) => row.status === "Pending GM Approval");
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
      label: t("kitchenManager.kpi.deliveryConfirmations"),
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
                  <TableHead>{t("kitchenManager.stationSkus")}</TableHead>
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
                    <TableCell>{locations.resolveName(row.areaLocationId)}</TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{row.station}</div>
                      <div className="text-xs text-muted-foreground">{row.skuSummary}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell className="text-xs">{row.neededBy}</TableCell>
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

export function KitchenRequestsPage() {
  const { t } = useFactoryTranslation();
  const { can } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const canDecide = can({ allOf: ["kitchen_requests.approve"] });
  const canSubmit = can({ allOf: ["kitchen_requests.submit"] });
  const locations = useLocationNames();
  const workspace = useKitchenManagerWorkspace();
  const [rejecting, setRejecting] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [areaFilter, setAreaFilter] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<"all" | KitchenRequestStatus>("all");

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
        <PageError title={t("kitchenManager.couldnTLoadKitchenRequests")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;
  const kitchenOptions = [...new Set(
    data.requestQueue.map((row) => row.areaLocationId).filter((id): id is string => id !== null),
  )];
  const filteredRequests = data.requestQueue.filter((row) => {
    const matchesArea = areaFilter === "all" || row.areaLocationId === areaFilter;
    const matchesStatus = statusFilter === "all" || row.status === statusFilter;
    return matchesArea && matchesStatus;
  });
  const linkedRequestId = searchParams.get("request");
  const linkedRequest = data.requestQueue.find((row) => row.id === linkedRequestId) ?? null;
  const displayedRequests = linkedRequest ? [linkedRequest] : filteredRequests;

  function setLinkedRequest(requestId: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (requestId) next.set("request", requestId);
    else next.delete("request");
    router.replace(next.size ? `${pathname}?${next.toString()}` : pathname, { scroll: false });
  }

  return (
    <ProtectedRoute check={{ allOf: ["kitchen_requests.read"] }}>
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
                    <SelectItem value="Pending GM Approval">{t("kitchenManager.pendingGmApproval")}</SelectItem>
                    <SelectItem value="Approved">{t("kitchenManager.approved_2")}</SelectItem>
                    <SelectItem value="Partially Fulfilled">{t("kitchenManager.partiallyFulfilled")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeaderFilters>
          }
          contentPadding="bare"
        >
          <p className="sr-only" role="status" aria-live="polite">
            {t(
              `Showing ${displayedRequests.length} of ${data.requestQueue.length} requests.`,
              `عرض ${displayedRequests.length} من أصل ${data.requestQueue.length} طلبات.`,
            )}
          </p>
          <DataTableScroll divider>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenManager.request")}</TableHead>
                  <TableHead>{t("kitchenManager.owner")}</TableHead>
                  <TableHead>{t("kitchenManager.area")}</TableHead>
                  <TableHead>{t("kitchenManager.skus")}</TableHead>
                  <TableHead>{t("kitchenManager.requested")}</TableHead>
                  <TableHead>{t("kitchenManager.approved")}</TableHead>
                  <TableHead>{t("kitchenManager.status")}</TableHead>
                  <TableActionHead actionCount={canDecide ? 3 : 1}>{t("kitchenManager.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedRequests.length === 0 ? <TableEmptyRow colSpan={9} message={t("kitchenManager.noRequestsMatchTheCurrentFilters")} /> : null}
                {displayedRequests.map((row) => (
                  <TableRow key={row.id} data-request-area={row.areaLocationId ?? undefined} data-request-status={row.status}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id, "KR")}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell>{locations.resolveName(row.areaLocationId)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{row.skuSummary}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell><StatusBadge label={t(requestStatusKey[row.status])} tone={requestTone[row.status]} /></TableCell>
                    <TableActionCell actionCount={canDecide ? 3 : 1}>
                      <KitchenRequestView
                        row={row}
                        open={linkedRequestId === null ? undefined : linkedRequestId === row.id}
                        onOpenChange={(open) => setLinkedRequest(open ? row.id : null)}
                      />
                      {canDecide ? (
                        <>
                      <TableActionButton
                        label={t(`Approve ${shortId(row.id, "KR")}`, `اعتماد ${shortId(row.id, "KR")}`)}
                        tooltip={t("Approve request", "اعتماد الطلب")}
                        variant="default"
                        disabled={row.status !== "Pending GM Approval" || workspace.confirming === row.id}
                        loading={workspace.confirming === row.id}
                        onClick={() => void workspace.approveRequest(row.id)}
                      >
                        <CheckCircle2 className="size-3" />
                      </TableActionButton>
                      <TableActionButton
                        label={t(`Reject ${shortId(row.id, "KR")}`, `رفض ${shortId(row.id, "KR")}`)}
                        tooltip={t("Reject with reason", "رفض مع ذكر السبب")}
                        variant="destructive"
                        disabled={row.status !== "Pending GM Approval" || workspace.confirming === row.id}
                        onClick={() => setRejecting(row.id)}
                      >
                        <XCircle className="size-3" />
                      </TableActionButton>
                        </>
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
  const { t } = useFactoryTranslation();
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
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenManager.ledger")}</TableHead>
                  <TableHead>{t("kitchenManager.request")}</TableHead>
                  <TableHead>{t("kitchenManager.area")}</TableHead>
                  <TableHead>{t("kitchenManager.dispatched")}</TableHead>
                  <TableHead>{t("kitchenManager.received")}</TableHead>
                  <TableHead>{t("kitchenManager.variance")}</TableHead>
                  <TableHead>{t("kitchenManager.status")}</TableHead>
                  <TableHead>{t("kitchenManager.note")}</TableHead>
                  <TableActionHead actionCount={canReceive ? 2 : 1}>{t("kitchenManager.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.deliveries.map((row) => (
                  <Fragment key={row.id}>
                    <TableRow className={toneRowBg[deliveryTone[row.status]]}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{shortId(row.id, "DLV")}</TableCell>
                      <TableCell className="font-mono text-xs">{shortId(row.requestId, "KR")}</TableCell>
                      <TableCell>{locations.resolveName(row.areaLocationId)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.dispatchedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.receivedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                      <TableCell><StatusBadge label={t(deliveryStatusKey[row.status])} tone={deliveryTone[row.status]} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.driverNote}</TableCell>
                      <TableActionCell actionCount={canReceive ? 2 : 1}>
                        <KitchenDeliveryView row={row} />
                        {canReceive ? <TableActionButton
                          label={t("kitchenManager.confirm")}
                          variant="default"
                          disabled={row.status === "Confirmed" || workspace.confirming === row.requestId}
                          loading={workspace.confirming === row.requestId}
                          onClick={() => void workspace.confirmDelivery(row.requestId)}
                        >
                          <PackageCheck className="size-3" />
                        </TableActionButton> : null}
                      </TableActionCell>
                    </TableRow>
                    {row.lines?.length ? (
                      <TableRow>
                        <TableCell colSpan={9} className="bg-muted/20 px-4 py-3">
                          <div className="overflow-x-auto rounded-md border border-border/60 bg-background">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>{t("kitchenManager.lineId")}</TableHead>
                                  <TableHead>{t("kitchenManager.sku")}</TableHead>
                                  <TableHead>{t("kitchenManager.dispatched")}</TableHead>
                                  <TableHead>{t("kitchenManager.received")}</TableHead>
                                  <TableHead>{t("kitchenManager.variance")}</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {row.lines.map((line) => {
                                  const received = Number(workspace.receivedQtyByLineId[line.id] ?? line.approvedQtyG);
                                  const variance = Number.isFinite(received) ? received - line.approvedQtyG : 0;
                                  return (
                                    <TableRow key={line.id}>
                                      <TableCell className="font-mono text-xs">{shortId(line.id)}</TableCell>
                                      <TableCell className="font-mono text-xs">{line.itemId}</TableCell>
                                      <TableCell className="font-mono text-xs">{formatGrams(line.approvedQtyG)}</TableCell>
                                      <TableCell>
                                        <Input
                                          type="number"
                                          min="0"
                                          step="1"
                                          className="h-8 w-32 font-mono"
                                          value={workspace.receivedQtyByLineId[line.id] ?? String(line.approvedQtyG)}
                                          onChange={(event) => workspace.updateReceivedQty(line.id, event.target.value)}
                                          dir="ltr"
                                        />
                                      </TableCell>
                                      <TableCell className="font-mono text-xs">{formatGrams(Math.abs(variance))}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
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
                      {t("Dispatched", "المرسل")}: <span dir="ltr">{formatGrams(row.dispatchedGrams)}</span> / {row.updatedAt}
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
