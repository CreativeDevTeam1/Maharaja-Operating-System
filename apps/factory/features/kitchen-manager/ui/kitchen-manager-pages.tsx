"use client";

import { Fragment } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  Boxes,
  ChefHat,
  ClipboardList,
  ExternalLink,
  FileWarning,
  PackageCheck,
  Plus,
  Send,
  ShieldCheck,
  Timer,
  Truck,
} from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Badge,
  Button,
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
} from "@maharaja/ui";
import {
  DataTableScroll,
  FieldBlock,
  FilterBar,
  FilterField,
  FormGrid,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  TableActionButton,
  TableEmptyRow,
  ValidationItem,
  ValidationPanel,
} from "@/components";
import { formatGrams, toneBadge, toneRowBg, useFactoryTranslation, type Tone } from "@/lib";
import { useKitchenManagerWorkspace } from "../application/use-kitchen-manager-workspace";
import { useNewKitchenRequest } from "../application/use-new-kitchen-request";
import type {
  KitchenArea,
  KitchenAlertPriority,
  KitchenConsumption,
  KitchenDeliveryStatus,
  KitchenRequestStatus,
} from "../domain/types";

const areaKey: Record<KitchenArea, string> = {
  "Main Kitchen": "kitchenManager.area.mainKitchen",
  Spices: "kitchenManager.area.spices",
};

const requestStatusKey: Record<KitchenRequestStatus, string> = {
  Draft: "kitchenManager.requestStatus.draft",
  "Pending GM Approval": "kitchenManager.requestStatus.pendingGmApproval",
  Approved: "kitchenManager.requestStatus.approved",
  "Partially Fulfilled": "kitchenManager.requestStatus.partiallyFulfilled",
  Fulfilled: "kitchenManager.requestStatus.fulfilled",
  Rejected: "kitchenManager.requestStatus.rejected",
};

const deliveryStatusKey: Record<KitchenDeliveryStatus, string> = {
  "In transit": "kitchenManager.deliveryStatus.inTransit",
  "Ready for confirmation": "kitchenManager.deliveryStatus.ready",
  Partial: "kitchenManager.deliveryStatus.partial",
  Confirmed: "kitchenManager.deliveryStatus.confirmed",
  Exception: "kitchenManager.deliveryStatus.exception",
};

const priorityKey: Record<KitchenAlertPriority, string> = {
  Critical: "kitchenManager.priority.critical",
  High: "kitchenManager.priority.high",
  Medium: "kitchenManager.priority.medium",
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

function KitchenHeader({ title, description }: { title: string; description: string }) {
  const { t } = useFactoryTranslation();
  return (
    <PageHeader
      icon={ChefHat}
      iconTone="info"
      title={title}
      description={description}
      actions={
        <>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/kitchen/requests">{t("kitchenManager.requestQueue")}</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/dashboard/kitchen/new-request">
              <Plus className="size-3.5" />
              {t("kitchenManager.newRequest")}
            </Link>
          </Button>
        </>
      }
    />
  );
}

export function KitchenManagerDashboardPage() {
  const { t } = useFactoryTranslation();
  const workspace = useKitchenManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageError title={t("kitchenManager.couldnTLoadKitchenWorkspace")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;
  const mainKitchenRequests = data.requestQueue.filter((row) => row.area === "Main Kitchen");
  const mainKitchenDeliveries = data.deliveries.filter((row) => row.area === "Main Kitchen");
  const mainKitchenConsumption = data.consumption.filter((row) => row.area === "Main Kitchen");
  const mainKitchenAlerts = data.alerts.filter((row) => row.area === "Main Kitchen");
  const dashboardKpis = [
    {
      id: "pending",
      icon: ClipboardList,
      label: "Main kitchen pending requests",
      value: String(mainKitchenRequests.filter((row) => row.status === "Pending GM Approval").length),
      sub: "Scoped to Main Kitchen",
      tone: "warning" as Tone,
    },
    {
      id: "approved",
      icon: PackageCheck,
      label: "Main kitchen approved for dispatch",
      value: String(mainKitchenRequests.filter((row) => row.status === "Approved" || row.status === "Partially Fulfilled").length),
      sub: "Awaiting inventory issue",
      tone: "info" as Tone,
    },
    {
      id: "deliveries",
      icon: Truck,
      label: "Main kitchen delivery confirmations",
      value: String(mainKitchenDeliveries.filter((row) => row.status === "Confirmed").length),
      sub: `${mainKitchenDeliveries.length} total delivery records`,
      tone: mainKitchenDeliveries.length ? "warning" as Tone : "success" as Tone,
    },
    {
      id: "sla",
      icon: Timer,
      label: "Main kitchen SLA risk",
      value: String(mainKitchenAlerts.filter((row) => row.priority === "Critical" || row.priority === "High").length),
      sub: "Time-sensitive issues",
      tone: "danger" as Tone,
    },
    {
      id: "stock",
      icon: Boxes,
      label: "Main kitchen stock on hand",
      value: formatGrams(mainKitchenConsumption.reduce((sum, row) => sum + row.actualGrams, 0)),
      sub: "Kitchen-scoped consumption footprint",
      tone: "default" as Tone,
    },
    {
      id: "batches",
      icon: ChefHat,
      label: "Active production batches",
      value: String(new Set(mainKitchenConsumption.map((row) => row.batch)).size),
      sub: "Production work in progress",
      tone: mainKitchenConsumption.length ? "warning" as Tone : "default" as Tone,
    },
    {
      id: "bom",
      icon: AlertTriangle,
      label: "BOM deviation flags",
      value: String(mainKitchenConsumption.filter((row) => row.status !== "On plan").length),
      sub: "Consumption variance review",
      tone: mainKitchenConsumption.some((row) => row.status !== "On plan") ? "warning" as Tone : "success" as Tone,
    },
  ];

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
      <PageContainer spacing="loose">
        <KitchenHeader
          title={t("kitchenManager.kitchenManagerDashboard")}
          description={t("kitchenManager.dailyControlSurfaceForMainKitchen")}
        />

        <StatusBanner
          tone="warning"
          title={t("kitchenManager.3KitchenItemsNeedActionBefore")}
          description={t("kitchenManager.prioritiseGmApprovalFollowUpPartial")}
        />

        <MiniKpiGrid columns={5}>
          {dashboardKpis.map((item) => (
            <MiniKpi key={item.id} icon={item.icon} label={item.label} value={item.value} sub={item.sub} tone={item.tone} />
          ))}
        </MiniKpiGrid>

          <SectionCard
            icon={ClipboardList}
            title={t("kitchenManager.activeKitchenRequests")}
            description={t("Main Kitchen demand and approval state.", "حالة الطلب والاعتماد للمطبخ الرئيسي.")}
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
                  <StickyActionsHead minWidth="7rem">{t("kitchenManager.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mainKitchenRequests.length === 0 ? <TableEmptyRow colSpan={8} message={t("kitchenManager.noRequestsMatchTheCurrentFilters")} /> : null}
                {mainKitchenRequests.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[requestTone[row.status]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{t(areaKey[row.area])}</TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{row.station}</div>
                      <div className="text-xs text-muted-foreground">{row.skuSummary}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell className="text-xs">{row.neededBy}</TableCell>
                    <TableCell><StatusBadge label={t(requestStatusKey[row.status])} tone={requestTone[row.status]} /></TableCell>
                    <StickyActionsCell>
                      <TableActionButton label={t(`Open ${row.id}`, `فتح ${row.id}`)} tooltip={t("kitchenManager.openRequest")} asChild>
                        <Link href="/dashboard/kitchen/requests"><ExternalLink className="size-3" /></Link>
                      </TableActionButton>
                    </StickyActionsCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <SectionCard
            icon={Truck}
            title={t("kitchenManager.deliveryReadiness")}
            description={t("Main Kitchen dispatches awaiting confirmation.", "تسليمات المطبخ الرئيسي بانتظار التأكيد.")}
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
                    <StickyActionsHead minWidth="7rem">{t("kitchenManager.actions")}</StickyActionsHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mainKitchenDeliveries.length === 0 ? <TableEmptyRow colSpan={6} message={t("kitchenManager.noDeliveriesNeedConfirmation")} /> : null}
                  {mainKitchenDeliveries.slice(0, 4).map((row) => (
                    <TableRow key={row.id} className={toneRowBg[deliveryTone[row.status]]}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                      <TableCell className="font-mono text-xs">{row.requestId}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.dispatchedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                      <TableCell><StatusBadge label={t(deliveryStatusKey[row.status])} tone={deliveryTone[row.status]} /></TableCell>
                      <StickyActionsCell>
                        <TableActionButton label={row.status === "Confirmed" ? t("kitchenManager.view") : t("kitchenManager.confirm")} asChild>
                          <Link href="/dashboard/kitchen/deliveries"><ExternalLink className="size-3" /></Link>
                        </TableActionButton>
                      </StickyActionsCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableScroll>
          </SectionCard>

          <SectionCard
            icon={AlertTriangle}
            title={t("kitchenManager.serviceWindowRisks")}
            description={t("Main Kitchen exceptions, variance notes, and SLA risk.", "استثناءات المطبخ الرئيسي ومخاطر SLA وملاحظات الانحراف.")}
            contentClassName="space-y-3"
          >
            {mainKitchenAlerts.slice(0, 4).map((row) => (
              <div key={row.id} className="rounded-md border border-border/60 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{row.title}</p>
                    <p className="text-xs text-muted-foreground">{row.linkedRecord} / {row.age}</p>
                  </div>
                  <StatusBadge label={t(priorityKey[row.priority])} tone={priorityTone[row.priority]} />
                </div>
              </div>
            ))}
            {mainKitchenAlerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("kitchenManager.noKitchenAlertsNeedReview")}</p>
            ) : null}
            <Button variant="outline" size="sm" className="w-full" asChild>
              <Link href="/dashboard/kitchen/alerts">
                <BellRing className="size-3.5" />
                {t("kitchenManager.reviewAlerts")}
              </Link>
            </Button>
          </SectionCard>
        </section>

        <ValidationPanel
          icon={ShieldCheck}
          title={t("kitchenManager.operationalChecks")}
          description={t("kitchenManager.requiredControlsBeforeKitchenWorkCan")}
          actions={
            <>
              <Button className="w-full gap-1.5" asChild>
                <Link href="/dashboard/kitchen/deliveries"><Truck className="size-3.5" />{t("kitchenManager.confirmDeliveries")}</Link>
              </Button>
              <Button className="w-full gap-1.5" variant="outline" asChild>
                <Link href="/dashboard/kitchen/alerts"><BellRing className="size-3.5" />{t("kitchenManager.reviewAlerts")}</Link>
              </Button>
            </>
          }
        >
          <ValidationItem label={t("kitchenManager.approvedRequestsOnlyReachInventoryDispatch")} ok detail={t("kitchenManager.pendingGmApprovalStaysBlocked")} />
          <ValidationItem label={t("kitchenManager.partialDeliveriesRequireReceiverNote")} ok={false} detail={t("kitchenManager.kr2036HasA1500")} />
          <ValidationItem label={t("kitchenManager.expiredStockNeverAppearsInFefo")} ok detail={t("kitchenManager.inventoryDispatchUsesUnexpiredBatches")} />
        </ValidationPanel>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function KitchenRequestsPage() {
  const { t } = useFactoryTranslation();
  const workspace = useKitchenManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageError title={t("kitchenManager.couldnTLoadKitchenRequests")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("kitchenManager.kitchenRequestQueue")}
          description={t("kitchenManager.trackRequestLifecycleFromDraftTo")}
        />
        <SectionCard
          icon={ClipboardList}
          title={t("kitchenManager.requests")}
          description={t("kitchenManager.roleSeparatedRequestOwnershipForMain")}
          contentPadding="bare"
        >
          <FilterBar
            divider
            primary={
              <FilterField label={t("kitchenManager.search")}>
                <Input aria-label={t("kitchenManager.searchRequests")} placeholder="KR-2038 / station / SKU" />
              </FilterField>
            }
            secondary={
              <>
                <FilterField label={t("kitchenManager.area")} width="sm">
                  <Select defaultValue="all">
                    <SelectTrigger aria-label={t("kitchenManager.area")}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("kitchenManager.all")}</SelectItem>
                      <SelectItem value="main">{t("kitchenManager.mainKitchen")}</SelectItem>
                      <SelectItem value="spices">{t("kitchenManager.spices")}</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label={t("kitchenManager.status")} width="md">
                  <Select defaultValue="all">
                    <SelectTrigger aria-label={t("kitchenManager.status")}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("kitchenManager.all")}</SelectItem>
                      <SelectItem value="pending">{t("kitchenManager.pendingGmApproval")}</SelectItem>
                      <SelectItem value="approved">{t("kitchenManager.approved_2")}</SelectItem>
                      <SelectItem value="partial">{t("kitchenManager.partiallyFulfilled")}</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
              </>
            }
          />
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("kitchenManager.request")}</TableHead>
                  <TableHead>{t("kitchenManager.owner")}</TableHead>
                  <TableHead>{t("kitchenManager.area")}</TableHead>
                  <TableHead>{t("kitchenManager.skus")}</TableHead>
                  <TableHead>{t("kitchenManager.requested")}</TableHead>
                  <TableHead>{t("kitchenManager.approved")}</TableHead>
                  <TableHead>{t("kitchenManager.priority")}</TableHead>
                  <TableHead>{t("kitchenManager.status")}</TableHead>
                  <StickyActionsHead minWidth="8rem">{t("kitchenManager.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.requestQueue.length === 0 ? <TableEmptyRow colSpan={9} message={t("kitchenManager.noRequestsMatchTheCurrentFilters")} /> : null}
                {data.requestQueue.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell>{t(areaKey[row.area])}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{row.skuSummary}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell><StatusBadge label={t(priorityKey[row.priority])} tone={priorityTone[row.priority]} /></TableCell>
                    <TableCell><StatusBadge label={t(requestStatusKey[row.status])} tone={requestTone[row.status]} /></TableCell>
                    <StickyActionsCell>
                      <TableActionButton label={t("kitchenManager.duplicate")} asChild><Link href="/dashboard/kitchen/new-request"><Plus className="size-3" /></Link></TableActionButton>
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

export function NewKitchenRequestPage() {
  const { t } = useFactoryTranslation();
  const request = useNewKitchenRequest();

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("kitchenManager.newKitchenRequest")}
          description={t("kitchenManager.createAGovernedIngredientRequestFor")}
        />
        <SectionCard
          icon={Plus}
          title={t("kitchenManager.requestDetails")}
          description={t("kitchenManager.allQuantitiesAreCapturedInGrams")}
        >
          {request.error ? (
            <StatusBanner tone="danger" title={t("kitchenManager.requestSubmitFailed")} description={request.error} />
          ) : null}
          {request.status === "saved" && request.createdId ? (
            <StatusBanner tone="success" title={t("kitchenManager.requestSubmitted")} description={request.createdId} />
          ) : null}
          <FormGrid columns={3}>
            <FieldBlock label={t("kitchenManager.kitchenArea")} required>
              <Select defaultValue="main">
                <SelectTrigger aria-label={t("kitchenManager.kitchenArea")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="main">{t("kitchenManager.mainKitchen")}</SelectItem>
                  <SelectItem value="spices">{t("kitchenManager.spices")}</SelectItem>
                </SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("kitchenManager.station")} required><Input placeholder={t("kitchenManager.bakeryLine")} /></FieldBlock>
            <FieldBlock label={t("kitchenManager.destinationKitchen")}>
              <Select value={request.destinationLocationId || "__default__"} onValueChange={(value) => request.setDestinationLocationId(value === "__default__" ? "" : value)}>
                <SelectTrigger aria-label={t("kitchenManager.destinationKitchen")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__default__">{t("kitchenManager.defaultKitchenDestination")}</SelectItem>
                  {request.kitchenLocations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.code} - {location.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("kitchenManager.neededBy")} required>
              <Input type="datetime-local" dir="ltr" value={request.needByDate} onChange={(event) => request.setNeedByDate(event.target.value)} />
            </FieldBlock>
            <FieldBlock label={t("kitchenManager.sku")} required>
              <Select value={request.itemId} onValueChange={request.setItemId}>
                <SelectTrigger aria-label={t("kitchenManager.sku")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {request.skus.map((sku) => (
                    <SelectItem key={sku.id} value={sku.id}>{sku.code} - {sku.nameEn}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("kitchenManager.quantityInGrams")} required>
              <Input type="number" min="1" step="1" value={request.requestedQtyG} onChange={(event) => request.setRequestedQtyG(event.target.value)} dir="ltr" />
            </FieldBlock>
            <FieldBlock label={t("kitchenManager.priority")} required>
              <Select defaultValue="high">
                <SelectTrigger aria-label={t("kitchenManager.priority")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="medium">{t("kitchenManager.medium")}</SelectItem>
                  <SelectItem value="high">{t("kitchenManager.high")}</SelectItem>
                  <SelectItem value="critical">{t("kitchenManager.critical")}</SelectItem>
                </SelectContent>
              </Select>
            </FieldBlock>
          </FormGrid>
          <div className="mt-4">
            <Label className="text-xs">{t("kitchenManager.operationalReason")}</Label>
            <Textarea className="mt-1 min-h-24" placeholder={t("kitchenManager.productionBatchShortageMenuNeedOr")} />
          </div>
        </SectionCard>

        <ValidationPanel
          title={t("kitchenManager.submissionRules")}
          description={t("kitchenManager.theSystemDecidesWhetherThisCan")}
          banner={
            <StatusBanner
              tone="warning"
              title={t("kitchenManager.gmApprovalMayBeRequired")}
              description={t("kitchenManager.criticalPriorityHighValueSpicesAnd")}
            />
          }
          actions={
            <>
              <Button className="w-full gap-1.5" disabled={!request.canSubmit || request.status === "saving"} onClick={() => void request.submit()}><Send className="size-3.5" />{t("kitchenManager.submitRequest")}</Button>
              <Button variant="outline" className="w-full gap-1.5" asChild><Link href="/dashboard/kitchen/requests">{t("kitchenManager.cancel")}</Link></Button>
            </>
          }
        >
          <ValidationItem label={t("kitchenManager.quantityMustBeGreaterThanZero")} ok detail={t("kitchenManager.requestWillBeStoredInGrams")} />
          <ValidationItem label={t("kitchenManager.skuMustBeActiveAndRequestable")} ok detail={t("kitchenManager.supplierOnlyOrInactiveSkusAre")} />
          <ValidationItem label={t("kitchenManager.approvalLogicAppliedBeforeDispatch")} ok detail={t("kitchenManager.inventorySeesOnlyApprovedRequests")} />
        </ValidationPanel>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function KitchenDeliveriesPage() {
  const { t } = useFactoryTranslation();
  const workspace = useKitchenManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageError title={t("kitchenManager.couldnTLoadDeliveries")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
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
                  <StickyActionsHead minWidth="10rem">{t("kitchenManager.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.deliveries.map((row) => (
                  <Fragment key={row.id}>
                    <TableRow className={toneRowBg[deliveryTone[row.status]]}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                      <TableCell className="font-mono text-xs">{row.requestId}</TableCell>
                      <TableCell>{t(areaKey[row.area])}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.dispatchedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.receivedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                      <TableCell><StatusBadge label={t(deliveryStatusKey[row.status])} tone={deliveryTone[row.status]} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.driverNote}</TableCell>
                      <StickyActionsCell>
                        <TableActionButton
                          label={row.status === "Confirmed" ? t("kitchenManager.view") : t("kitchenManager.confirm")}
                          variant={row.status === "Confirmed" ? "outline" : "default"}
                          disabled={row.status === "Confirmed" || workspace.confirming === row.requestId}
                          onClick={() => void workspace.confirmDelivery(row.requestId)}
                        >
                          <PackageCheck className="size-3" />
                        </TableActionButton>
                      </StickyActionsCell>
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
                                      <TableCell className="font-mono text-xs">{line.id}</TableCell>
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
      </PageContainer>
    </ProtectedRoute>
  );
}

export function KitchenConsumptionPage() {
  const { t } = useFactoryTranslation();
  const workspace = useKitchenManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageError title={t("kitchenManager.couldnTLoadConsumption")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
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
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                      <TableCell>{t(areaKey[row.area])}</TableCell>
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
  const workspace = useKitchenManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageError title={t("kitchenManager.couldnTLoadKitchenAlerts")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("kitchenManager.kitchenAlerts")}
          description={t("kitchenManager.exceptionsBlockedRequestsVarianceNotesAnd")}
        />
        <StatusBanner
          tone="danger"
          title={t("kitchenManager.criticalSpicesRequestBlocked")}
          description={t("kitchenManager.kr2037NeedsGmApprovalBefore")}
        />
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
                  <TableHead>{t("kitchenManager.priority")}</TableHead>
                  <TableHead>{t("kitchenManager.title")}</TableHead>
                  <TableHead>{t("kitchenManager.owner")}</TableHead>
                  <TableHead>{t("kitchenManager.age")}</TableHead>
                  <TableHead>{t("kitchenManager.linkedRecord")}</TableHead>
                  <StickyActionsHead minWidth="8rem">{t("kitchenManager.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.alerts.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[priorityTone[row.priority]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{t(areaKey[row.area])}</TableCell>
                    <TableCell><StatusBadge label={t(priorityKey[row.priority])} tone={priorityTone[row.priority]} /></TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell className="font-mono text-xs">{row.age}</TableCell>
                    <TableCell className="font-mono text-xs">{row.linkedRecord}</TableCell>
                    <StickyActionsCell>
                      <TableActionButton label={t("kitchenManager.review")} asChild>
                        <Link href="/dashboard/kitchen/requests"><FileWarning className="size-3" /></Link>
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
