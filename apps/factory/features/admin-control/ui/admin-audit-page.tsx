"use client";

import * as React from "react";
import { ClipboardList, Eye } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import type { AuditLogItem } from "@maharaja/api/factory";
import {
  Badge,
  CardHeaderFilters,
  DetailsDialogGrid,
  DetailsDialogItem,
  Input,
  MegaFilter,
  MegaFilterSection,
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
  ViewDetailsDialog,
} from "@maharaja/ui";
import {
  DataTableScroll,
  FilterField,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
  TablePagination,
} from "@/components";
import { formatDate, formatDateTime, shortId, useFactoryTranslation, usePagination } from "@/lib";
import { useAdminAudit } from "../application/use-admin-control";

type EventType = "all" | "business" | "security";

const ARABIC_ACTIONS: Record<string, string> = {
  "access_denied": "رفض الوصول",
  "attendance_corrected": "تصحيح سجل الحضور",
  "branch_request_approved_partial": "اعتماد طلب فرع جزئياً",
  "branch_request_discrepancy_closed": "إغلاق اختلاف طلب الفرع",
  "goods_receipt_batch_created": "إنشاء دفعة مخزون من الاستلام",
  "goods_receipt_line_recorded": "تسجيل بند استلام",
  "goods_receipt_recorded": "تسجيل استلام بضاعة",
  "goods_receipt_stock_movement_posted": "تسجيل حركة مخزون للاستلام",
  "inventory_adjustment_submitted": "إرسال تسوية مخزون",
  "inventory_exit_stock_movement_posted": "تسجيل حركة صرف مخزون",
  "kitchen_request_discrepancy_closed": "إغلاق اختلاف طلب المطبخ",
  "kitchen_request_discrepancy_report_submitted": "إرسال تقرير اختلاف المطبخ",
  "production_batch_finalized": "إنهاء دفعة الإنتاج",
  "production_deviation_explained": "شرح انحراف الإنتاج",
  "production_deviation_investigation_closed": "إغلاق تحقيق انحراف الإنتاج",
  "production_deviation_reviewed": "مراجعة انحراف الإنتاج",
  "transfer_voucher_generated": "إنشاء سند تحويل",
  "transfer_voucher_line_generated": "إنشاء بند سند تحويل",
};

const ARABIC_ENTITIES: Record<string, string> = {
  admin: "الإدارة",
  adjustment: "التسوية",
  attachments: "المرفقات",
  branch_requests: "طلبات الفروع",
  consumptions: "الاستهلاك",
  employee_consumptions: "استهلاك الموظفين",
  inventory: "المخزون",
  inventory_adjustments: "تسويات المخزون",
  kitchen: "المطبخ",
  locations: "المواقع",
  notifications: "الإشعارات",
  production_batches: "دفعات الإنتاج",
  recipes: "الوصفات",
  skus: "الأصناف",
  suppliers: "الموردين",
  users: "المستخدمين",
};

const ARABIC_VERBS: Record<string, string> = {
  approve: "اعتماد",
  approve_full: "اعتماد كامل",
  approve_partial: "اعتماد جزئي",
  archive: "أرشفة",
  cancel: "إلغاء",
  confirm_receipt: "تأكيد الاستلام",
  consume: "استهلاك",
  create: "إنشاء",
  deactivate: "إلغاء تنشيط",
  delete: "حذف",
  dispatch: "صرف",
  finalize: "إنهاء",
  mark_all_read: "تعليم الكل كمقروء",
  read: "تعليم كمقروء",
  reject: "رفض",
  retry: "إعادة المحاولة",
  submit: "إرسال",
  update: "تحديث",
  update_permissions: "تحديث الصلاحيات",
  update_role_permissions: "تحديث صلاحيات الدور",
  update_status: "تحديث الحالة",
  void: "إلغاء المستند",
};

function normalize(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[\s.-]+/g, "_")
    .toLowerCase();
}

function humanize(value: string) {
  const words = normalize(value).replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function actionLabel(action: string, isRtl: boolean) {
  if (!isRtl) return humanize(action);
  const normalized = normalize(action);
  const direct = ARABIC_ACTIONS[normalized];
  if (direct) return direct;
  const separator = normalized.indexOf("_");
  const dot = action.indexOf(".");
  const entityKey = normalize(dot >= 0 ? action.slice(0, dot) : separator >= 0 ? action.slice(0, separator) : action);
  const verbKey = normalize(dot >= 0 ? action.slice(dot + 1) : separator >= 0 ? action.slice(separator + 1) : action);
  const verb = ARABIC_VERBS[verbKey];
  const entity = ARABIC_ENTITIES[entityKey];
  return verb && entity ? `${verb} ${entity}` : direct ?? action;
}

function entityLabel(value: string, isRtl: boolean) {
  return isRtl ? ARABIC_ENTITIES[normalize(value)] ?? value : humanize(value);
}

function isSecurity(row: AuditLogItem) {
  return normalize(row.action) === "access_denied" || normalize(row.area) === "authorization";
}

function asRecord(value: AuditLogItem["beforeState"]): Record<string, unknown> {
  return value && !Array.isArray(value) && typeof value === "object" ? value : {};
}

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

function ChangeList({ row, emptyLabel }: { row: AuditLogItem; emptyLabel: string }) {
  const before = asRecord(row.beforeState);
  const after = asRecord(row.afterState);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  if (keys.length === 0) return <span className="text-muted-foreground">{emptyLabel}</span>;

  return (
    <div className="space-y-2">
      {keys.map((key) => (
        <div key={key} className="grid gap-1 rounded-md border border-border/70 p-2 sm:grid-cols-[10rem_1fr]">
          <span className="font-medium">{humanize(key)}</span>
          <bdi className="break-all font-mono text-xs text-muted-foreground">
            {key in before ? displayValue(before[key]) : "—"} → {key in after ? displayValue(after[key]) : "—"}
          </bdi>
        </div>
      ))}
    </div>
  );
}

export function AdminAuditPage() {
  const { t, dir, isRtl } = useFactoryTranslation();
  const admin = useAdminAudit();
  const [query, setQuery] = React.useState("");
  const [eventType, setEventType] = React.useState<EventType>("business");
  const [area, setArea] = React.useState("all");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [draftAdvanced, setDraftAdvanced] = React.useState({ query: "", eventType: "business" as EventType, from: "", to: "" });

  const rows = React.useMemo(() => admin.audit?.items ?? [], [admin.audit?.items]);
  const areas = React.useMemo(() => [...new Set(rows.map((row) => row.area))].sort(), [rows]);
  const filtered = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (eventType === "security" && !isSecurity(row)) return false;
      if (eventType === "business" && isSecurity(row)) return false;
      if (area !== "all" && row.area !== area) return false;
      const day = row.occurredAt.slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      return !needle || [row.action, row.area, row.affectedEntity, row.affectedId, row.actorName, row.reference]
        .some((value) => value?.toLowerCase().includes(needle));
    });
  }, [area, eventType, from, query, rows, to]);
  const pagination = usePagination(filtered);

  if (admin.status === "loading") {
    return <ProtectedRoute check={{ allOf: ["audit.view"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (admin.status === "error") {
    return <ProtectedRoute check={{ allOf: ["audit.view"] }}><PageError title={t("admin.auditLoadFailed")} message={admin.error ?? ""} /></ProtectedRoute>;
  }

  return (
    <ProtectedRoute check={{ allOf: ["audit.view"] }}>
      <PageContainer>
        <PageHeader
          icon={ClipboardList}
          iconTone="primary"
          title={t("admin.auditTitle")}
          description={t("admin.auditDescription")}
        />

        <SectionCard
          icon={ClipboardList}
          title={t("admin.auditLog")}
          description={t("admin.auditLogDescription", { count: admin.audit?.totalCount ?? 0 })}
          headerActionsLabel={t("admin.auditFilters")}
          headerActions={
            <CardHeaderFilters columns={2} aria-label={t("admin.auditFilters")} dir={dir}>
              <FilterField label={t("admin.area")} width="md">
                <Select value={area} onValueChange={setArea}>
                  <SelectTrigger aria-label={t("admin.area")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("admin.auditAllAreas")}</SelectItem>
                    {areas.map((value) => <SelectItem key={value} value={value}>{entityLabel(value, isRtl)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FilterField>
              <FilterField label={t("More filters", "المزيد من عوامل التصفية")} width="md">
                <MegaFilter
                  label={t("More filters", "المزيد من عوامل التصفية")}
                  activeCount={(query ? 1 : 0) + (eventType !== "business" ? 1 : 0) + (from || to ? 1 : 0)}
                  applyLabel={t("Apply filters", "تطبيق عوامل التصفية")}
                  resetLabel={t("Reset filters", "إعادة ضبط عوامل التصفية")}
                  onOpenChange={(open) => { if (open) setDraftAdvanced({ query, eventType, from, to }); }}
                  onApply={() => {
                    setQuery(draftAdvanced.query);
                    setEventType(draftAdvanced.eventType);
                    setFrom(draftAdvanced.from);
                    setTo(draftAdvanced.to);
                  }}
                  onReset={() => {
                    const neutral = { query: "", eventType: "business" as EventType, from: "", to: "" };
                    setDraftAdvanced(neutral);
                    setQuery("");
                    setEventType("business");
                    setFrom("");
                    setTo("");
                  }}
                >
                  <MegaFilterSection title={t("admin.auditSearch")} columns={1}>
                    <Input
                      value={draftAdvanced.query}
                      onChange={(event) => setDraftAdvanced((current) => ({ ...current, query: event.target.value }))}
                      placeholder={t("admin.auditSearchPlaceholder")}
                      aria-label={t("admin.auditSearch")}
                    />
                  </MegaFilterSection>
                  <MegaFilterSection title={t("admin.auditEventType")} columns={1}>
                    <Select value={draftAdvanced.eventType} onValueChange={(value) => setDraftAdvanced((current) => ({ ...current, eventType: value as EventType }))}>
                      <SelectTrigger aria-label={t("admin.auditEventType")}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="business">{t("admin.auditBusiness")}</SelectItem>
                        <SelectItem value="security">{t("admin.auditSecurity")}</SelectItem>
                        <SelectItem value="all">{t("admin.auditAllEvents")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </MegaFilterSection>
                  <MegaFilterSection title={t("Date range", "النطاق الزمني")} columns={2}>
                    <Input type="date" aria-label={t("admin.auditFrom")} value={draftAdvanced.from} onChange={(event) => setDraftAdvanced((current) => ({ ...current, from: event.target.value }))} />
                    <Input type="date" aria-label={t("admin.auditTo")} value={draftAdvanced.to} min={draftAdvanced.from || undefined} onChange={(event) => setDraftAdvanced((current) => ({ ...current, to: event.target.value }))} />
                  </MegaFilterSection>
                </MegaFilter>
              </FilterField>
            </CardHeaderFilters>
          }
          contentPadding="bare"
        >
          <DataTableScroll divider>
            <Table dir={dir}>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("admin.occurredAt")}</TableHead>
                  <TableHead>{t("admin.auditActivity")}</TableHead>
                  <TableHead>{t("admin.actor")}</TableHead>
                  <TableHead>{t("admin.entity")}</TableHead>
                  <TableHead>{t("admin.auditEventType")}</TableHead>
                  <TableActionHead actionCount={1}>{t("admin.details")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => {
                  const security = isSecurity(row);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="ps-4 whitespace-nowrap font-mono text-xs"><bdi>{formatDateTime(row.occurredAt)}</bdi></TableCell>
                      <TableCell>
                        <p className="font-medium">{actionLabel(row.action, isRtl)}</p>
                        <p className="text-xs text-muted-foreground">{entityLabel(row.area, isRtl)}</p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{row.actorName ?? t("admin.unknownActor")}</p>
                        {row.actorId ? <p className="font-mono text-xs text-muted-foreground"><bdi>{shortId(row.actorId)}</bdi></p> : null}
                      </TableCell>
                      <TableCell>
                        <p>{entityLabel(row.affectedEntity, isRtl)}</p>
                        <p className="font-mono text-xs text-muted-foreground"><bdi>{row.reference ?? shortId(row.affectedId)}</bdi></p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{security ? t("admin.auditSecurity") : t("admin.auditBusiness")}</Badge>
                      </TableCell>
                      <TableActionCell actionCount={1}>
                        <ViewDetailsDialog
                          trigger={<TableActionButton label={t("admin.viewAuditEvent")} tooltip={t("admin.details")}><Eye className="size-3" /></TableActionButton>}
                          title={actionLabel(row.action, isRtl)}
                          description={formatDateTime(row.occurredAt)}
                          closeLabel={t("admin.closeDetails")}
                          dir={dir}
                        >
                          <DetailsDialogGrid>
                            <DetailsDialogItem label={t("admin.action")} value={actionLabel(row.action, isRtl)} />
                            <DetailsDialogItem label={t("admin.actor")} value={row.actorName ?? t("admin.unknownActor")} />
                            <DetailsDialogItem label={t("admin.area")} value={entityLabel(row.area, isRtl)} />
                            <DetailsDialogItem label={t("admin.entity")} value={`${entityLabel(row.affectedEntity, isRtl)} · ${shortId(row.affectedId)}`} valueClassName="font-mono text-xs" />
                            <DetailsDialogItem label={t("admin.occurredAt")} value={<bdi>{formatDateTime(row.occurredAt)}</bdi>} />
                            <DetailsDialogItem label={t("admin.selfApproval")} value={row.isSelfApproval ? t("admin.yes") : t("admin.no")} />
                            {row.documentDate ? <DetailsDialogItem label={t("admin.invoiceDate")} value={<bdi>{formatDate(row.documentDate)}</bdi>} /> : null}
                            {row.reference ? <DetailsDialogItem label={t("admin.reference")} value={<bdi>{row.reference}</bdi>} valueClassName="font-mono text-xs" /> : null}
                            <DetailsDialogItem wide label={t("admin.auditChanges")} value={<ChangeList row={row} emptyLabel={t("admin.auditNoChanges")} />} />
                            <DetailsDialogItem wide label={t("admin.auditTechnicalCode")} value={<bdi>{row.action}</bdi>} valueClassName="font-mono text-xs" />
                          </DetailsDialogGrid>
                        </ViewDetailsDialog>
                      </TableActionCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 ? <TableEmptyRow colSpan={6} message={t("admin.noAudit")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
