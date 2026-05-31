"use client";

import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  ChefHat,
  ClipboardList,
  ExternalLink,
  FileWarning,
  PackageCheck,
  Plus,
  Send,
  ShieldCheck,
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
  PageHeader,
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
import { formatGrams, toneBadge, toneRowBg, useFactoryTranslation, type Tone } from "@/lib";
import { useKitchenManagerWorkspace } from "../application/use-kitchen-manager-workspace";
import type { KitchenAlertPriority, KitchenDeliveryStatus, KitchenRequestStatus } from "../domain/types";

const requestTone: Record<KitchenRequestStatus, Tone> = {
  Draft: "default",
  "Pending GM Approval": "warning",
  Approved: "info",
  "Partially Fulfilled": "warning",
  Fulfilled: "success",
  Rejected: "danger",
};

const deliveryTone: Record<KitchenDeliveryStatus, Tone> = {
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
      badges={<Badge variant="outline">{t("Main Kitchen & Spices", "Main Kitchen & Spices")}</Badge>}
      actions={
        <>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/kitchen/requests">{t("Request queue", "Request queue")}</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/dashboard/kitchen/new-request">
              <Plus className="size-3.5" />
              {t("New request", "New request")}
            </Link>
          </Button>
        </>
      }
    />
  );
}

export function KitchenManagerDashboardPage() {
  const { t } = useFactoryTranslation();
  const data = useKitchenManagerWorkspace();

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer spacing="loose">
        <KitchenHeader
          title={t("Kitchen Manager Dashboard", "Kitchen Manager Dashboard")}
          description={t("Daily control surface for Main Kitchen and Spices requests, deliveries, consumption, and exceptions.", "Daily control surface for Main Kitchen and Spices requests, deliveries, consumption, and exceptions.")}
        />

        <StatusBanner
          tone="warning"
          title={t("3 kitchen items need action before service window", "3 kitchen items need action before service window")}
          description={t("Prioritise GM approval follow-up, partial delivery confirmation, and over-plan consumption review.", "Prioritise GM approval follow-up, partial delivery confirmation, and over-plan consumption review.")}
        />

        <MiniKpiGrid>
          {data.kpis.map((item) => (
            <MiniKpi key={item.id} icon={item.icon} label={item.label} value={item.value} sub={item.sub} tone={item.tone} />
          ))}
        </MiniKpiGrid>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <SectionCard icon={ClipboardList} title={t("Active Kitchen Requests", "Active Kitchen Requests")} description={t("Main Kitchen and Spices demand, approval, and fulfillment state.", "Main Kitchen and Spices demand, approval, and fulfillment state.")} contentPadding="bare">
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="ps-4">{t("Request", "Request")}</TableHead>
                    <TableHead>{t("Area", "Area")}</TableHead>
                    <TableHead>{t("Station / SKUs", "Station / SKUs")}</TableHead>
                    <TableHead>{t("Requested", "Requested")}</TableHead>
                    <TableHead>{t("Approved", "Approved")}</TableHead>
                    <TableHead>{t("Needed by", "Needed by")}</TableHead>
                    <TableHead>{t("Status", "Status")}</TableHead>
                    <StickyActionsHead minWidth="7rem">{t("Actions", "Actions")}</StickyActionsHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.requestQueue.map((row) => (
                    <TableRow key={row.id} className={toneRowBg[requestTone[row.status]]}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                      <TableCell>{row.area}</TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{row.station}</div>
                        <div className="text-xs text-muted-foreground">{row.skuSummary}</div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                      <TableCell className="text-xs">{row.neededBy}</TableCell>
                      <TableCell><StatusBadge label={row.status} tone={requestTone[row.status]} /></TableCell>
                      <StickyActionsCell>
                        <Button size="icon-xs" variant="outline" asChild aria-label={t(`Open ${row.id}`, `Open ${row.id}`)}>
                          <Link href="/dashboard/kitchen/requests"><ExternalLink className="size-3" /></Link>
                        </Button>
                      </StickyActionsCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableScroll>
          </SectionCard>

          <ValidationPanel
            icon={ShieldCheck}
            title={t("Operational Checks", "Operational Checks")}
            description={t("Required controls before kitchen work can proceed.", "Required controls before kitchen work can proceed.")}
            actions={
              <>
                <Button className="w-full gap-1.5" asChild>
                  <Link href="/dashboard/kitchen/deliveries"><Truck className="size-3.5" />{t("Confirm deliveries", "Confirm deliveries")}</Link>
                </Button>
                <Button className="w-full gap-1.5" variant="outline" asChild>
                  <Link href="/dashboard/kitchen/alerts"><BellRing className="size-3.5" />{t("Review alerts", "Review alerts")}</Link>
                </Button>
              </>
            }
          >
            <ValidationItem label={t("Approved requests only reach inventory dispatch", "Approved requests only reach inventory dispatch")} ok detail={t("Pending GM approval stays blocked.", "Pending GM approval stays blocked.")} />
            <ValidationItem label={t("Partial deliveries require receiver note", "Partial deliveries require receiver note")} ok={false} detail={t("KR-2036 has a 1,500 g variance.", "KR-2036 has a 1,500 g variance.")} />
            <ValidationItem label={t("Expired stock never appears in FEFO issue", "Expired stock never appears in FEFO issue")} ok detail={t("Inventory dispatch uses unexpired batches.", "Inventory dispatch uses unexpired batches.")} />
          </ValidationPanel>
        </div>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function KitchenRequestsPage() {
  const { t } = useFactoryTranslation();
  const data = useKitchenManagerWorkspace();

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer>
        <KitchenHeader title={t("Kitchen Request Queue", "Kitchen Request Queue")} description={t("Track request lifecycle from draft to GM approval, inventory dispatch, partial fulfilment, and closure.", "Track request lifecycle from draft to GM approval, inventory dispatch, partial fulfilment, and closure.")} />
        <SectionCard icon={ClipboardList} title={t("Requests", "Requests")} description={t("Role-separated request ownership for Main Kitchen and Spices.", "Role-separated request ownership for Main Kitchen and Spices.")} contentPadding="bare">
          <FilterBar
            divider
            primary={<FilterField label={t("Search", "Search")}><Input aria-label={t("Search requests", "Search requests")} placeholder="KR-2038 / station / SKU" /></FilterField>}
            secondary={
              <>
                <FilterField label={t("Area", "Area")} width="sm"><Select defaultValue="all"><SelectTrigger aria-label={t("Area", "Area")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem><SelectItem value="main">Main Kitchen</SelectItem><SelectItem value="spices">Spices</SelectItem></SelectContent></Select></FilterField>
                <FilterField label={t("Status", "Status")} width="md"><Select defaultValue="all"><SelectTrigger aria-label={t("Status", "Status")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem><SelectItem value="pending">Pending GM Approval</SelectItem><SelectItem value="approved">Approved</SelectItem><SelectItem value="partial">Partially Fulfilled</SelectItem></SelectContent></Select></FilterField>
              </>
            }
          />
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">Request</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Area</TableHead>
                  <TableHead>SKUs</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Approved</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <StickyActionsHead minWidth="8rem">Actions</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.requestQueue.length === 0 ? <TableEmptyRow colSpan={9} message={t("No requests match the current filters.", "No requests match the current filters.")} /> : null}
                {data.requestQueue.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell>{row.area}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{row.skuSummary}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell><StatusBadge label={row.priority} tone={priorityTone[row.priority]} /></TableCell>
                    <TableCell><StatusBadge label={row.status} tone={requestTone[row.status]} /></TableCell>
                    <StickyActionsCell>
                      <Button size="xs" variant="outline" asChild><Link href="/dashboard/kitchen/new-request">Duplicate</Link></Button>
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

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.write"] }}>
      <PageContainer>
        <KitchenHeader title={t("New Kitchen Request", "New Kitchen Request")} description={t("Create a governed ingredient request for Main Kitchen or Spices. High-risk or unusual requests go to GM approval.", "Create a governed ingredient request for Main Kitchen or Spices. High-risk or unusual requests go to GM approval.")} />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <SectionCard icon={Plus} title={t("Request Details", "Request Details")} description={t("All quantities are captured in grams for canonical inventory processing.", "All quantities are captured in grams for canonical inventory processing.")}>
            <FormGrid columns={3}>
              <FieldBlock label={t("Kitchen area", "Kitchen area")} required><Select defaultValue="main"><SelectTrigger aria-label={t("Kitchen area", "Kitchen area")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="main">Main Kitchen</SelectItem><SelectItem value="spices">Spices</SelectItem></SelectContent></Select></FieldBlock>
              <FieldBlock label={t("Station", "Station")} required><Input placeholder="Bakery line" /></FieldBlock>
              <FieldBlock label={t("Needed by", "Needed by")} required><Input type="datetime-local" /></FieldBlock>
              <FieldBlock label={t("SKU", "SKU")} required><Select defaultValue="flour"><SelectTrigger aria-label={t("SKU", "SKU")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="flour">Flour Type 55</SelectItem><SelectItem value="cream">Heavy Cream</SelectItem><SelectItem value="saffron">Saffron Strands</SelectItem></SelectContent></Select></FieldBlock>
              <FieldBlock label={t("Quantity in grams", "Quantity in grams")} required><Input type="number" min="1" step="1" defaultValue="24000" dir="ltr" /></FieldBlock>
              <FieldBlock label={t("Priority", "Priority")} required><Select defaultValue="high"><SelectTrigger aria-label={t("Priority", "Priority")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="medium">Medium</SelectItem><SelectItem value="high">High</SelectItem><SelectItem value="critical">Critical</SelectItem></SelectContent></Select></FieldBlock>
            </FormGrid>
            <div className="mt-4">
              <Label className="text-xs">{t("Operational reason", "Operational reason")}</Label>
              <Textarea className="mt-1 min-h-24" placeholder="Production batch, shortage, menu need, or replacement reason" />
            </div>
          </SectionCard>

          <ValidationPanel
            title={t("Submission Rules", "Submission Rules")}
            description={t("The system decides whether this can go directly to inventory or needs GM approval.", "The system decides whether this can go directly to inventory or needs GM approval.")}
            banner={<StatusBanner tone="warning" title={t("GM approval may be required", "GM approval may be required")} description={t("Critical priority, high-value spices, and unusual quantities are routed to the General Manager.", "Critical priority, high-value spices, and unusual quantities are routed to the General Manager.")} />}
            actions={
              <>
                <Button className="w-full gap-1.5"><Send className="size-3.5" />{t("Submit request", "Submit request")}</Button>
                <Button variant="outline" className="w-full gap-1.5" asChild><Link href="/dashboard/kitchen/requests">{t("Cancel", "Cancel")}</Link></Button>
              </>
            }
          >
            <ValidationItem label={t("Quantity must be greater than zero", "Quantity must be greater than zero")} ok detail={t("Request will be stored in grams.", "Request will be stored in grams.")} />
            <ValidationItem label={t("SKU must be active and requestable by kitchen", "SKU must be active and requestable by kitchen")} ok detail={t("Supplier-only or inactive SKUs are blocked.", "Supplier-only or inactive SKUs are blocked.")} />
            <ValidationItem label={t("Approval logic applied before dispatch", "Approval logic applied before dispatch")} ok detail={t("Inventory sees only approved requests.", "Inventory sees only approved requests.")} />
          </ValidationPanel>
        </div>
      </PageContainer>
    </ProtectedRoute>
  );
}

export function KitchenDeliveriesPage() {
  const { t } = useFactoryTranslation();
  const data = useKitchenManagerWorkspace();

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.confirm"] }}>
      <PageContainer>
        <KitchenHeader title={t("Delivery Confirmation", "Delivery Confirmation")} description={t("Confirm dispatched quantities, record variances, and trigger delivery exceptions.", "Confirm dispatched quantities, record variances, and trigger delivery exceptions.")} />
        <SectionCard icon={Truck} title={t("Inbound Dispatches", "Inbound Dispatches")} description={t("Kitchen-side acknowledgement of inventory dispatches.", "Kitchen-side acknowledgement of inventory dispatches.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader><TableRow><TableHead className="ps-4">Ledger</TableHead><TableHead>Request</TableHead><TableHead>Area</TableHead><TableHead>Dispatched</TableHead><TableHead>Received</TableHead><TableHead>Variance</TableHead><TableHead>Status</TableHead><TableHead>Note</TableHead><StickyActionsHead minWidth="10rem">Actions</StickyActionsHead></TableRow></TableHeader>
              <TableBody>
                {data.deliveries.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[deliveryTone[row.status]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell className="font-mono text-xs">{row.requestId}</TableCell>
                    <TableCell>{row.area}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.dispatchedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.receivedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                    <TableCell><StatusBadge label={row.status} tone={deliveryTone[row.status]} /></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{row.driverNote}</TableCell>
                    <StickyActionsCell><Button size="xs" variant={row.status === "Confirmed" ? "outline" : "default"}>{row.status === "Confirmed" ? "View" : "Confirm"}</Button></StickyActionsCell>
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

export function KitchenConsumptionPage() {
  const { t } = useFactoryTranslation();
  const data = useKitchenManagerWorkspace();

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer>
        <KitchenHeader title={t("Kitchen Consumption Monitoring", "Kitchen Consumption Monitoring")} description={t("Compare planned versus actual usage by area, SKU, and FEFO batch.", "Compare planned versus actual usage by area, SKU, and FEFO batch.")} />
        <SectionCard icon={PackageCheck} title={t("Consumption Variance", "Consumption Variance")} description={t("Supports operational review without directly changing stock.", "Supports operational review without directly changing stock.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader><TableRow><TableHead className="ps-4">Record</TableHead><TableHead>Area</TableHead><TableHead>SKU</TableHead><TableHead>Batch</TableHead><TableHead>Planned</TableHead><TableHead>Actual</TableHead><TableHead>Variance</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.consumption.map((row) => {
                  const tone: Tone = row.status === "On plan" ? "success" : row.status === "Over plan" ? "danger" : "warning";
                  return (
                    <TableRow key={row.id} className={toneRowBg[tone]}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                      <TableCell>{row.area}</TableCell>
                      <TableCell>{row.sku}</TableCell>
                      <TableCell className="font-mono text-xs">{row.batch}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.plannedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.actualGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                      <TableCell><StatusBadge label={row.status} tone={tone} /></TableCell>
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
  const data = useKitchenManagerWorkspace();

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer>
        <KitchenHeader title={t("Kitchen Alerts", "Kitchen Alerts")} description={t("Exceptions, blocked requests, variance notes, and service-window risks.", "Exceptions, blocked requests, variance notes, and service-window risks.")} />
        <StatusBanner tone="danger" title={t("Critical Spices request blocked", "Critical Spices request blocked")} description={t("KR-2037 needs GM approval before inventory can dispatch saffron.", "KR-2037 needs GM approval before inventory can dispatch saffron.")} />
        <SectionCard icon={AlertTriangle} title={t("Alert Queue", "Alert Queue")} description={t("Prioritised kitchen-side operational exceptions.", "Prioritised kitchen-side operational exceptions.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader><TableRow><TableHead className="ps-4">Alert</TableHead><TableHead>Area</TableHead><TableHead>Priority</TableHead><TableHead>Title</TableHead><TableHead>Owner</TableHead><TableHead>Age</TableHead><TableHead>Linked record</TableHead><StickyActionsHead minWidth="8rem">Actions</StickyActionsHead></TableRow></TableHeader>
              <TableBody>
                {data.alerts.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[priorityTone[row.priority]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{row.area}</TableCell>
                    <TableCell><StatusBadge label={row.priority} tone={priorityTone[row.priority]} /></TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell className="font-mono text-xs">{row.age}</TableCell>
                    <TableCell className="font-mono text-xs">{row.linkedRecord}</TableCell>
                    <StickyActionsCell><Button size="xs" variant="outline" asChild><Link href="/dashboard/kitchen/requests"><FileWarning className="size-3" />Review</Link></Button></StickyActionsCell>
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

export function KitchenManagerScreenInventoryPage() {
  const { t } = useFactoryTranslation();
  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer>
        <KitchenHeader title={t("Kitchen Screen Inventory", "Kitchen Screen Inventory")} description={t("Implementation-ready page hierarchy and component composition for Kitchen Manager.", "Implementation-ready page hierarchy and component composition for Kitchen Manager.")} />
        <SectionCard icon={ChefHat} title={t("Navigation and Page Hierarchy", "Navigation and Page Hierarchy")} description={t("All screens use Factory UI framework components and the shared shell.", "All screens use Factory UI framework components and the shared shell.")}>
          <SummaryGrid columns={3}>
            <SummaryItem label="Dashboard" value="/dashboard/kitchen" tone="info" />
            <SummaryItem label="Request Queue" value="/dashboard/kitchen/requests" tone="warning" />
            <SummaryItem label="New Request" value="/dashboard/kitchen/new-request" tone="success" />
            <SummaryItem label="Deliveries" value="/dashboard/kitchen/deliveries" tone="info" />
            <SummaryItem label="Consumption" value="/dashboard/kitchen/consumption" tone="warning" />
            <SummaryItem label="Alerts" value="/dashboard/kitchen/alerts" tone="warning" />
          </SummaryGrid>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
