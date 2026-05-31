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
  Timer,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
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
  TableEmptyRow,
  ValidationItem,
  ValidationPanel,
} from "@/components";
import { formatGrams, toneBadge, toneRowBg, useFactoryTranslation, type Tone } from "@/lib";
import { useKitchenManagerWorkspace } from "../application/use-kitchen-manager-workspace";
import type {
  KitchenArea,
  KitchenAlertPriority,
  KitchenConsumption,
  KitchenDeliveryStatus,
  KitchenKpiIconKey,
  KitchenRequestStatus,
} from "../domain/types";

type Bilingual = readonly [string, string];

const kpiIcon: Record<KitchenKpiIconKey, LucideIcon> = {
  requests: ClipboardList,
  approved: PackageCheck,
  deliveries: Truck,
  sla: Timer,
};

const kpiLabel: Record<KitchenKpiIconKey, Bilingual> = {
  requests: ["Pending requests", "طلبات قيد الانتظار"],
  approved: ["Approved for dispatch", "معتمد للصرف"],
  deliveries: ["Delivery confirmations", "تأكيدات التسليم"],
  sla: ["Request SLA risk", "مخاطر مهلة الطلب"],
};

const areaLabel: Record<KitchenArea, Bilingual> = {
  "Main Kitchen": ["Main Kitchen", "المطبخ الرئيسي"],
  Spices: ["Spices", "التوابل"],
};

const requestStatusLabel: Record<KitchenRequestStatus, Bilingual> = {
  Draft: ["Draft", "مسودة"],
  "Pending GM Approval": ["Pending GM Approval", "بانتظار اعتماد المدير العام"],
  Approved: ["Approved", "معتمد"],
  "Partially Fulfilled": ["Partially Fulfilled", "منفذ جزئيا"],
  Fulfilled: ["Fulfilled", "منفذ بالكامل"],
  Rejected: ["Rejected", "مرفوض"],
};

const deliveryStatusLabel: Record<KitchenDeliveryStatus, Bilingual> = {
  "Ready for confirmation": ["Ready for confirmation", "جاهز للتأكيد"],
  Partial: ["Partial", "جزئي"],
  Confirmed: ["Confirmed", "مؤكد"],
  Exception: ["Exception", "استثناء"],
};

const priorityLabel: Record<KitchenAlertPriority, Bilingual> = {
  Critical: ["Critical", "حرجة"],
  High: ["High", "عالية"],
  Medium: ["Medium", "متوسطة"],
};

const consumptionStatusLabel: Record<KitchenConsumption["status"], Bilingual> = {
  "On plan": ["On plan", "ضمن الخطة"],
  "Over plan": ["Over plan", "أعلى من الخطة"],
  "Under plan": ["Under plan", "أقل من الخطة"],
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
            <Link href="/dashboard/kitchen/requests">{t("Request queue", "قائمة الطلبات")}</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/dashboard/kitchen/new-request">
              <Plus className="size-3.5" />
              {t("New request", "طلب جديد")}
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
      <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
        <PageError title={t("Couldn't load kitchen workspace", "تعذر تحميل مساحة عمل المطبخ")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer spacing="loose">
        <KitchenHeader
          title={t("Kitchen Manager Dashboard", "لوحة مدير المطبخ")}
          description={t(
            "Daily control surface for Main Kitchen and Spices requests, deliveries, consumption, and exceptions.",
            "سطح التحكم اليومي لطلبات المطبخ الرئيسي والتوابل والتسليمات والاستهلاك والاستثناءات.",
          )}
        />

        <StatusBanner
          tone="warning"
          title={t("3 kitchen items need action before service window", "3 عناصر للمطبخ تحتاج إجراء قبل نافذة الخدمة")}
          description={t(
            "Prioritise GM approval follow-up, partial delivery confirmation, and over-plan consumption review.",
            "أعط الأولوية لمتابعة اعتماد المدير العام وتأكيد التسليم الجزئي ومراجعة الاستهلاك الزائد عن الخطة.",
          )}
        />

        <MiniKpiGrid>
          {data.kpis.map((item) => (
            <MiniKpi key={item.id} icon={kpiIcon[item.iconKey]} label={t(...kpiLabel[item.iconKey])} value={item.value} sub={item.sub} tone={item.tone} />
          ))}
        </MiniKpiGrid>

        <SectionCard
          icon={ClipboardList}
          title={t("Active Kitchen Requests", "طلبات المطبخ النشطة")}
          description={t("Main Kitchen and Spices demand, approval, and fulfillment state.", "حالة الطلب والاعتماد والتنفيذ للمطبخ الرئيسي والتوابل.")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("Request", "الطلب")}</TableHead>
                  <TableHead>{t("Area", "المنطقة")}</TableHead>
                  <TableHead>{t("Station / SKUs", "المحطة / الأصناف")}</TableHead>
                  <TableHead>{t("Requested", "المطلوب")}</TableHead>
                  <TableHead>{t("Approved", "المعتمد")}</TableHead>
                  <TableHead>{t("Needed by", "مطلوب بحلول")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <StickyActionsHead minWidth="7rem">{t("Actions", "الإجراءات")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.requestQueue.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[requestTone[row.status]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{t(...areaLabel[row.area])}</TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{row.station}</div>
                      <div className="text-xs text-muted-foreground">{row.skuSummary}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell className="text-xs">{row.neededBy}</TableCell>
                    <TableCell><StatusBadge label={t(...requestStatusLabel[row.status])} tone={requestTone[row.status]} /></TableCell>
                    <StickyActionsCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button size="icon-xs" variant="outline" asChild aria-label={t(`Open ${row.id}`, `فتح ${row.id}`)}>
                            <Link href="/dashboard/kitchen/requests"><ExternalLink className="size-3" /></Link>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>{t("Open request", "فتح الطلب")}</TooltipContent>
                      </Tooltip>
                    </StickyActionsCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <ValidationPanel
          icon={ShieldCheck}
          title={t("Operational Checks", "الفحوصات التشغيلية")}
          description={t("Required controls before kitchen work can proceed.", "الضوابط المطلوبة قبل أن يستمر عمل المطبخ.")}
          actions={
            <>
              <Button className="w-full gap-1.5" asChild>
                <Link href="/dashboard/kitchen/deliveries"><Truck className="size-3.5" />{t("Confirm deliveries", "تأكيد التسليمات")}</Link>
              </Button>
              <Button className="w-full gap-1.5" variant="outline" asChild>
                <Link href="/dashboard/kitchen/alerts"><BellRing className="size-3.5" />{t("Review alerts", "مراجعة التنبيهات")}</Link>
              </Button>
            </>
          }
        >
          <ValidationItem label={t("Approved requests only reach inventory dispatch", "الطلبات المعتمدة فقط تصل إلى صرف المخزون")} ok detail={t("Pending GM approval stays blocked.", "يبقى ما ينتظر اعتماد المدير العام محظورا.")} />
          <ValidationItem label={t("Partial deliveries require receiver note", "التسليمات الجزئية تتطلب ملاحظة المستلم")} ok={false} detail={t("KR-2036 has a 1,500 g variance.", "الطلب KR-2036 به فرق 1,500 جم.")} />
          <ValidationItem label={t("Expired stock never appears in FEFO issue", "المخزون المنتهي لا يظهر في صرف FEFO")} ok detail={t("Inventory dispatch uses unexpired batches.", "يستخدم صرف المخزون الدفعات غير المنتهية.")} />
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
      <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
        <PageError title={t("Couldn't load kitchen requests", "تعذر تحميل طلبات المطبخ")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("Kitchen Request Queue", "قائمة طلبات المطبخ")}
          description={t(
            "Track request lifecycle from draft to GM approval, inventory dispatch, partial fulfilment, and closure.",
            "تتبع دورة حياة الطلب من المسودة إلى اعتماد المدير العام وصرف المخزون والتنفيذ الجزئي والإغلاق.",
          )}
        />
        <SectionCard
          icon={ClipboardList}
          title={t("Requests", "الطلبات")}
          description={t("Role-separated request ownership for Main Kitchen and Spices.", "ملكية الطلبات مفصولة حسب الدور للمطبخ الرئيسي والتوابل.")}
          contentPadding="bare"
        >
          <FilterBar
            divider
            primary={
              <FilterField label={t("Search", "بحث")}>
                <Input aria-label={t("Search requests", "بحث في الطلبات")} placeholder="KR-2038 / station / SKU" />
              </FilterField>
            }
            secondary={
              <>
                <FilterField label={t("Area", "المنطقة")} width="sm">
                  <Select defaultValue="all">
                    <SelectTrigger aria-label={t("Area", "المنطقة")}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("All", "الكل")}</SelectItem>
                      <SelectItem value="main">{t("Main Kitchen", "المطبخ الرئيسي")}</SelectItem>
                      <SelectItem value="spices">{t("Spices", "التوابل")}</SelectItem>
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label={t("Status", "الحالة")} width="md">
                  <Select defaultValue="all">
                    <SelectTrigger aria-label={t("Status", "الحالة")}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("All", "الكل")}</SelectItem>
                      <SelectItem value="pending">{t("Pending GM Approval", "بانتظار اعتماد المدير العام")}</SelectItem>
                      <SelectItem value="approved">{t("Approved", "معتمد")}</SelectItem>
                      <SelectItem value="partial">{t("Partially Fulfilled", "منفذ جزئيا")}</SelectItem>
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
                  <TableHead className="ps-4">{t("Request", "الطلب")}</TableHead>
                  <TableHead>{t("Owner", "المسؤول")}</TableHead>
                  <TableHead>{t("Area", "المنطقة")}</TableHead>
                  <TableHead>{t("SKUs", "الأصناف")}</TableHead>
                  <TableHead>{t("Requested", "المطلوب")}</TableHead>
                  <TableHead>{t("Approved", "المعتمد")}</TableHead>
                  <TableHead>{t("Priority", "الأولوية")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <StickyActionsHead minWidth="8rem">{t("Actions", "الإجراءات")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.requestQueue.length === 0 ? <TableEmptyRow colSpan={9} message={t("No requests match the current filters.", "لا توجد طلبات تطابق الفلاتر الحالية.")} /> : null}
                {data.requestQueue.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell>{t(...areaLabel[row.area])}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{row.skuSummary}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.requestedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.approvedGrams ? formatGrams(row.approvedGrams) : "-"}</TableCell>
                    <TableCell><StatusBadge label={t(...priorityLabel[row.priority])} tone={priorityTone[row.priority]} /></TableCell>
                    <TableCell><StatusBadge label={t(...requestStatusLabel[row.status])} tone={requestTone[row.status]} /></TableCell>
                    <StickyActionsCell>
                      <Button size="xs" variant="outline" asChild><Link href="/dashboard/kitchen/new-request">{t("Duplicate", "نسخ")}</Link></Button>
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
        <KitchenHeader
          title={t("New Kitchen Request", "طلب مطبخ جديد")}
          description={t(
            "Create a governed ingredient request for Main Kitchen or Spices. High-risk or unusual requests go to GM approval.",
            "أنشئ طلب مكونات خاضعا للحوكمة للمطبخ الرئيسي أو التوابل. الطلبات عالية الخطورة أو غير المعتادة تذهب لاعتماد المدير العام.",
          )}
        />
        <SectionCard
          icon={Plus}
          title={t("Request Details", "تفاصيل الطلب")}
          description={t("All quantities are captured in grams for canonical inventory processing.", "تُسجل جميع الكميات بالجرام للمعالجة المعيارية للمخزون.")}
        >
          <FormGrid columns={3}>
            <FieldBlock label={t("Kitchen area", "منطقة المطبخ")} required>
              <Select defaultValue="main">
                <SelectTrigger aria-label={t("Kitchen area", "منطقة المطبخ")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="main">{t("Main Kitchen", "المطبخ الرئيسي")}</SelectItem>
                  <SelectItem value="spices">{t("Spices", "التوابل")}</SelectItem>
                </SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("Station", "المحطة")} required><Input placeholder={t("Bakery line", "خط المخبوزات")} /></FieldBlock>
            <FieldBlock label={t("Needed by", "مطلوب بحلول")} required><Input type="datetime-local" dir="ltr" /></FieldBlock>
            <FieldBlock label={t("SKU", "الصنف")} required>
              <Select defaultValue="flour">
                <SelectTrigger aria-label={t("SKU", "الصنف")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="flour">Flour Type 55</SelectItem>
                  <SelectItem value="cream">Heavy Cream</SelectItem>
                  <SelectItem value="saffron">Saffron Strands</SelectItem>
                </SelectContent>
              </Select>
            </FieldBlock>
            <FieldBlock label={t("Quantity in grams", "الكمية بالجرام")} required><Input type="number" min="1" step="1" defaultValue="24000" dir="ltr" /></FieldBlock>
            <FieldBlock label={t("Priority", "الأولوية")} required>
              <Select defaultValue="high">
                <SelectTrigger aria-label={t("Priority", "الأولوية")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="medium">{t("Medium", "متوسطة")}</SelectItem>
                  <SelectItem value="high">{t("High", "عالية")}</SelectItem>
                  <SelectItem value="critical">{t("Critical", "حرجة")}</SelectItem>
                </SelectContent>
              </Select>
            </FieldBlock>
          </FormGrid>
          <div className="mt-4">
            <Label className="text-xs">{t("Operational reason", "السبب التشغيلي")}</Label>
            <Textarea className="mt-1 min-h-24" placeholder={t("Production batch, shortage, menu need, or replacement reason", "دفعة إنتاج أو نقص أو حاجة قائمة أو سبب استبدال")} />
          </div>
        </SectionCard>

        <ValidationPanel
          title={t("Submission Rules", "قواعد الإرسال")}
          description={t("The system decides whether this can go directly to inventory or needs GM approval.", "يقرر النظام ما إذا كان هذا يذهب مباشرة إلى المخزون أو يحتاج اعتماد المدير العام.")}
          banner={
            <StatusBanner
              tone="warning"
              title={t("GM approval may be required", "قد يتطلب اعتماد المدير العام")}
              description={t(
                "Critical priority, high-value spices, and unusual quantities are routed to the General Manager.",
                "الأولوية الحرجة والتوابل عالية القيمة والكميات غير المعتادة تُحال إلى المدير العام.",
              )}
            />
          }
          actions={
            <>
              <Button className="w-full gap-1.5"><Send className="size-3.5" />{t("Submit request", "إرسال الطلب")}</Button>
              <Button variant="outline" className="w-full gap-1.5" asChild><Link href="/dashboard/kitchen/requests">{t("Cancel", "إلغاء")}</Link></Button>
            </>
          }
        >
          <ValidationItem label={t("Quantity must be greater than zero", "يجب أن تكون الكمية أكبر من صفر")} ok detail={t("Request will be stored in grams.", "سيُخزن الطلب بالجرام.")} />
          <ValidationItem label={t("SKU must be active and requestable by kitchen", "يجب أن يكون الصنف نشطا وقابلا للطلب من المطبخ")} ok detail={t("Supplier-only or inactive SKUs are blocked.", "الأصناف الخاصة بالموردين فقط أو غير النشطة محظورة.")} />
          <ValidationItem label={t("Approval logic applied before dispatch", "يُطبق منطق الاعتماد قبل الصرف")} ok detail={t("Inventory sees only approved requests.", "يرى المخزون الطلبات المعتمدة فقط.")} />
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
      <ProtectedRoute check={{ allOf: ["factory.kitchen.confirm"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.kitchen.confirm"] }}>
        <PageError title={t("Couldn't load deliveries", "تعذر تحميل التسليمات")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.confirm"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("Delivery Confirmation", "تأكيد التسليم")}
          description={t("Confirm dispatched quantities, record variances, and trigger delivery exceptions.", "أكد الكميات المصروفة وسجل الفروقات وأطلق استثناءات التسليم.")}
        />
        <SectionCard
          icon={Truck}
          title={t("Inbound Dispatches", "الصرفيات الواردة")}
          description={t("Kitchen-side acknowledgement of inventory dispatches.", "إقرار جانب المطبخ بصرفيات المخزون.")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("Ledger", "السجل")}</TableHead>
                  <TableHead>{t("Request", "الطلب")}</TableHead>
                  <TableHead>{t("Area", "المنطقة")}</TableHead>
                  <TableHead>{t("Dispatched", "المصروف")}</TableHead>
                  <TableHead>{t("Received", "المستلم")}</TableHead>
                  <TableHead>{t("Variance", "الفرق")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                  <TableHead>{t("Note", "ملاحظة")}</TableHead>
                  <StickyActionsHead minWidth="10rem">{t("Actions", "الإجراءات")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.deliveries.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[deliveryTone[row.status]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell className="font-mono text-xs">{row.requestId}</TableCell>
                    <TableCell>{t(...areaLabel[row.area])}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.dispatchedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.receivedGrams)}</TableCell>
                    <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                    <TableCell><StatusBadge label={t(...deliveryStatusLabel[row.status])} tone={deliveryTone[row.status]} /></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{row.driverNote}</TableCell>
                    <StickyActionsCell>
                      <Button size="xs" variant={row.status === "Confirmed" ? "outline" : "default"}>
                        {row.status === "Confirmed" ? t("View", "عرض") : t("Confirm", "تأكيد")}
                      </Button>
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

export function KitchenConsumptionPage() {
  const { t } = useFactoryTranslation();
  const workspace = useKitchenManagerWorkspace();

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
        <PageError title={t("Couldn't load consumption", "تعذر تحميل الاستهلاك")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("Kitchen Consumption Monitoring", "مراقبة استهلاك المطبخ")}
          description={t("Compare planned versus actual usage by area, SKU, and FEFO batch.", "قارن الاستخدام المخطط مقابل الفعلي حسب المنطقة والصنف ودفعة FEFO.")}
        />
        <SectionCard
          icon={PackageCheck}
          title={t("Consumption Variance", "فروق الاستهلاك")}
          description={t("Supports operational review without directly changing stock.", "يدعم المراجعة التشغيلية دون تغيير المخزون مباشرة.")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("Record", "السجل")}</TableHead>
                  <TableHead>{t("Area", "المنطقة")}</TableHead>
                  <TableHead>{t("SKU", "الصنف")}</TableHead>
                  <TableHead>{t("Batch", "الدفعة")}</TableHead>
                  <TableHead>{t("Planned", "المخطط")}</TableHead>
                  <TableHead>{t("Actual", "الفعلي")}</TableHead>
                  <TableHead>{t("Variance", "الفرق")}</TableHead>
                  <TableHead>{t("Status", "الحالة")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.consumption.map((row) => {
                  const tone: Tone = row.status === "On plan" ? "success" : row.status === "Over plan" ? "danger" : "warning";
                  return (
                    <TableRow key={row.id} className={toneRowBg[tone]}>
                      <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                      <TableCell>{t(...areaLabel[row.area])}</TableCell>
                      <TableCell>{row.sku}</TableCell>
                      <TableCell className="font-mono text-xs">{row.batch}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.plannedGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.actualGrams)}</TableCell>
                      <TableCell className="font-mono text-xs">{formatGrams(row.varianceGrams)}</TableCell>
                      <TableCell><StatusBadge label={t(...consumptionStatusLabel[row.status])} tone={tone} /></TableCell>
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
      <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }
  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
        <PageError title={t("Couldn't load kitchen alerts", "تعذر تحميل تنبيهات المطبخ")} message={workspace.error} />
      </ProtectedRoute>
    );
  }
  const data = workspace.data;

  return (
    <ProtectedRoute check={{ allOf: ["factory.kitchen.read"] }}>
      <PageContainer>
        <KitchenHeader
          title={t("Kitchen Alerts", "تنبيهات المطبخ")}
          description={t("Exceptions, blocked requests, variance notes, and service-window risks.", "الاستثناءات والطلبات المحظورة وملاحظات الفروقات ومخاطر نافذة الخدمة.")}
        />
        <StatusBanner
          tone="danger"
          title={t("Critical Spices request blocked", "طلب توابل حرج محظور")}
          description={t("KR-2037 needs GM approval before inventory can dispatch saffron.", "يحتاج الطلب KR-2037 اعتماد المدير العام قبل أن يصرف المخزون الزعفران.")}
        />
        <SectionCard
          icon={AlertTriangle}
          title={t("Alert Queue", "قائمة التنبيهات")}
          description={t("Prioritised kitchen-side operational exceptions.", "الاستثناءات التشغيلية لجانب المطبخ مرتبة حسب الأولوية.")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("Alert", "التنبيه")}</TableHead>
                  <TableHead>{t("Area", "المنطقة")}</TableHead>
                  <TableHead>{t("Priority", "الأولوية")}</TableHead>
                  <TableHead>{t("Title", "العنوان")}</TableHead>
                  <TableHead>{t("Owner", "المسؤول")}</TableHead>
                  <TableHead>{t("Age", "العمر")}</TableHead>
                  <TableHead>{t("Linked record", "السجل المرتبط")}</TableHead>
                  <StickyActionsHead minWidth="8rem">{t("Actions", "الإجراءات")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.alerts.map((row) => (
                  <TableRow key={row.id} className={toneRowBg[priorityTone[row.priority]]}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.id}</TableCell>
                    <TableCell>{t(...areaLabel[row.area])}</TableCell>
                    <TableCell><StatusBadge label={t(...priorityLabel[row.priority])} tone={priorityTone[row.priority]} /></TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>{row.owner}</TableCell>
                    <TableCell className="font-mono text-xs">{row.age}</TableCell>
                    <TableCell className="font-mono text-xs">{row.linkedRecord}</TableCell>
                    <StickyActionsCell>
                      <Button size="xs" variant="outline" asChild>
                        <Link href="/dashboard/kitchen/requests"><FileWarning className="size-3" />{t("Review", "مراجعة")}</Link>
                      </Button>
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
