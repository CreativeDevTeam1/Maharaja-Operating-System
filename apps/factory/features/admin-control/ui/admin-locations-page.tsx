"use client";

import * as React from "react";
import { Edit, MapPin, Plus, Power, PowerOff, Save, Star, X } from "lucide-react";
import type { LocationCreate, LocationResponse, LocationUpdate } from "@maharaja/api/factory";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
  CardHeaderFilters,
  DestructiveActionDialog,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  FilterField,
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
  TableActionButton,
  TableEmptyRow,
} from "@/components";
import { backendValueLabel, toneBadge, useFactoryTranslation } from "@/lib";
import { factoryAdminApi, locationsApi } from "@/lib/api";

const LOCATION_TYPES = ["Factory", "Kitchen", "Branch", "Virtual"] as const;
const FLOW_CRITICAL_CODES = new Set(["FACTORY-MAIN", "KITCHEN-MAIN", "KITCHEN-SPICES"]);
// Branch has no "default" consumer anywhere in the system today — every branch request
// names its branch explicitly — so it's left out rather than showing a toggle with no effect.
const DEFAULTABLE_TYPES = new Set(["Factory", "Kitchen"]);

type LocationType = (typeof LOCATION_TYPES)[number];
type ActiveFilter = "all" | "active" | "inactive";
type DialogMode = "create" | "edit";

type PageState =
  | { status: "loading"; rows: LocationResponse[]; error: null }
  | { status: "ready"; rows: LocationResponse[]; error: null }
  | { status: "error"; rows: LocationResponse[]; error: string };

type LocationForm = {
  code: string;
  nameEn: string;
  nameAr: string;
  type: LocationType;
  address: string;
  isActive: boolean;
};

function emptyCreateForm(): LocationForm {
  return { code: "", nameEn: "", nameAr: "", type: "Branch", address: "", isActive: true };
}

function formFromLocation(location: LocationResponse): LocationForm {
  return {
    code: location.code,
    nameEn: location.nameEn,
    nameAr: location.nameAr,
    type: LOCATION_TYPES.includes(location.type as LocationType) ? location.type as LocationType : "Virtual",
    address: location.address ?? "",
    isActive: location.isActive,
  };
}

function typeTone(type: string) {
  if (type === "Kitchen") return "info";
  if (type === "Branch") return "primary";
  if (type === "Factory") return "success";
  return "default";
}

function statusTone(isActive: boolean) {
  return isActive ? "success" : "default";
}

function normalizeCode(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "-");
}

function mutationErrorMessage(cause: unknown) {
  const message = cause instanceof Error ? cause.message : "Request failed.";
  if (message.toLowerCase().includes("duplicate") || message.toLowerCase().includes("exists")) return "Code already exists.";
  if (message.includes("403") || message.toLowerCase().includes("forbidden") || message.toLowerCase().includes("not permitted")) return "You are not permitted to manage locations.";
  return message;
}

function changedFields(target: LocationResponse, form: LocationForm): LocationUpdate {
  const next: LocationUpdate = {};
  if (form.nameEn.trim() !== target.nameEn) next.nameEn = form.nameEn.trim();
  if (form.nameAr.trim() !== target.nameAr) next.nameAr = form.nameAr.trim();
  // Always included: the API applies `address` unconditionally on update (it
  // has no way to tell "omitted" from "explicitly cleared" for a nullable field).
  next.address = form.address.trim() || null;
  if (form.isActive !== target.isActive) next.isActive = form.isActive;
  return next;
}

export function AdminLocationsPage() {
  const { t } = useFactoryTranslation();
  const { can } = useSession();
  const canManage = can({ allOf: ["locations.manage"] });
  const [state, setState] = React.useState<PageState>({ status: "loading", rows: [], error: null });
  const [typeFilter, setTypeFilter] = React.useState<LocationType | "all">("all");
  const [activeFilter, setActiveFilter] = React.useState<ActiveFilter>("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] = React.useState<DialogMode>("create");
  const [target, setTarget] = React.useState<LocationResponse | null>(null);
  const [form, setForm] = React.useState<LocationForm>(emptyCreateForm);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [settingDefault, setSettingDefault] = React.useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = React.useState<string | null>(null);
  const [deactivationTarget, setDeactivationTarget] = React.useState<LocationResponse | null>(null);

  const load = React.useCallback(async () => {
    try {
      const rows = await locationsApi.list({
        type: typeFilter === "all" ? undefined : typeFilter,
        isActive: activeFilter === "all" ? undefined : activeFilter === "active",
      });
      setState({ status: "ready", rows, error: null });
    } catch (cause) {
      setState({
        status: "error",
        rows: [],
        error: cause instanceof Error ? cause.message : "Failed to load locations.",
      });
    }
  }, [activeFilter, typeFilter]);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  function openCreate() {
    setDialogMode("create");
    setTarget(null);
    setForm(emptyCreateForm());
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(location: LocationResponse) {
    setDialogMode("edit");
    setTarget(location);
    setForm(formFromLocation(location));
    setFormError(null);
    setDialogOpen(true);
  }

  function setField<K extends keyof LocationForm>(key: K, value: LocationForm[K]) {
    setForm((current) => ({
      ...current,
      [key]: key === "code" && typeof value === "string" ? normalizeCode(value) : value,
    }));
    setFormError(null);
  }

  function validateForm() {
    if (dialogMode === "create" && !form.code.trim()) return "Code is required.";
    if (!form.nameEn.trim()) return "English name is required.";
    if (!form.nameAr.trim()) return "Arabic name is required.";
    if (!LOCATION_TYPES.includes(form.type)) return "Choose a valid location type.";
    return null;
  }

  async function submitForm() {
    if (!canManage) return;
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      if (dialogMode === "create") {
        const body: LocationCreate = {
          code: normalizeCode(form.code),
          nameEn: form.nameEn.trim(),
          nameAr: form.nameAr.trim(),
          type: form.type,
          address: form.address.trim() || null,
        };
        await locationsApi.create(body);
      } else if (target) {
        const body = changedFields(target, form);
        if (Object.keys(body).length) await locationsApi.update(target.id, body);
      }
      setDialogOpen(false);
      await load();
    } catch (cause) {
      setFormError(mutationErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  async function setDefaultLocation(location: LocationResponse) {
    if (!canManage || !DEFAULTABLE_TYPES.has(location.type) || !location.isActive || location.isDefault) return;
    setSettingDefault(location.id);
    setActionError(null);
    try {
      await factoryAdminApi.setDefaultReceivingLocation({ locationId: location.id });
      await load();
    } catch (cause) {
      setActionError(mutationErrorMessage(cause));
    } finally {
      setSettingDefault(null);
    }
  }

  async function updateLocationStatus(location: LocationResponse, isActive: boolean) {
    if (!canManage || (FLOW_CRITICAL_CODES.has(location.code) && !isActive)) return;
    setUpdatingStatus(location.id);
    setActionError(null);
    try {
      await locationsApi.update(location.id, { isActive });
      await load();
    } catch (cause) {
      const message = mutationErrorMessage(cause);
      setActionError(message);
      throw new Error(message);
    } finally {
      setUpdatingStatus(null);
    }
  }

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["locations.manage"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["locations.manage"] }}>
        <PageError title={t("adminLocations.loadFailed")} message={state.error} />
      </ProtectedRoute>
    );
  }

  const rows = state.rows;
  const totalLocations = rows.length;
  const activeCount = rows.filter((r) => r.isActive).length;
  const branchCount = rows.filter((r) => r.type === "Branch").length;
  return (
    <ProtectedRoute check={{ allOf: ["locations.manage"] }}>
      <PageContainer>
        <PageHeader
          icon={MapPin}
          iconTone="default"
          title={t("adminLocations.title")}
          description={t("adminLocations.description")}
          actions={canManage ? (
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-3.5" />
              {t("adminLocations.newLocation")}
            </Button>
          ) : undefined}
        />

        {!canManage ? (
          <StatusBanner
            tone="info"
            title={t("adminLocations.readOnlyTitle")}
            description={t("adminLocations.readOnlyDescription")}
          />
        ) : null}

        {actionError ? <StatusBanner tone="danger" title={t("adminLocations.setDefaultFailed")} description={actionError} /> : null}

        <MiniKpiGrid>
          <MiniKpi icon={MapPin} label={t("adminLocations.total")} value={String(totalLocations)} tone="default" />
          <MiniKpi icon={MapPin} label={t("adminLocations.active")} value={String(activeCount)} tone="success" />
          <MiniKpi icon={MapPin} label={t("adminLocations.branches")} value={String(branchCount)} tone="primary" />
        </MiniKpiGrid>

        <SectionCard
          icon={MapPin}
          title={t("adminLocations.allLocations")}
          description={t("adminLocations.allLocationsDesc")}
          headerActionsLabel={t("adminLocations.filters")}
          headerActions={
            <CardHeaderFilters columns={2} aria-label={t("adminLocations.filters")}>
              <FilterField label={t("adminLocations.filterType")} width="md">
                <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as LocationType | "all")}>
                  <SelectTrigger aria-label={t("adminLocations.filterType")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("adminLocations.allTypes")}</SelectItem>
                    {LOCATION_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>{backendValueLabel(type, t)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FilterField>
              <FilterField label={t("adminLocations.filterActive")} width="md">
                <Select value={activeFilter} onValueChange={(v) => setActiveFilter(v as ActiveFilter)}>
                  <SelectTrigger aria-label={t("adminLocations.filterActive")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("adminLocations.allStatuses")}</SelectItem>
                    <SelectItem value="active">{t("adminLocations.activeOnly")}</SelectItem>
                    <SelectItem value="inactive">{t("adminLocations.inactiveOnly")}</SelectItem>
                  </SelectContent>
                </Select>
              </FilterField>
            </CardHeaderFilters>
          }
          contentPadding="bare"
        >
          <DataTableScroll divider>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("adminLocations.code")}</TableHead>
                  <TableHead>{t("adminLocations.name")}</TableHead>
                  <TableHead>{t("adminLocations.type")}</TableHead>
                  <TableHead>{t("adminLocations.address")}</TableHead>
                  <TableHead>{t("adminLocations.default")}</TableHead>
                  <TableHead>{t("adminLocations.status")}</TableHead>
                  {canManage ? <TableActionHead actionCount={3}>{t("adminLocations.actions")}</TableActionHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.code}</TableCell>
                    <TableCell>
                      <div className="font-medium">{row.nameEn}</div>
                      <div className="text-xs text-muted-foreground" dir="rtl">{row.nameAr}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={toneBadge[typeTone(row.type)]}>{backendValueLabel(row.type, t)}</Badge>
                    </TableCell>
                    <TableCell className="max-w-72 truncate text-xs text-muted-foreground">{row.address ?? "—"}</TableCell>
                    <TableCell>
                      {row.isDefault ? (
                        <Badge variant="outline" className={toneBadge.info}>{t("adminLocations.default")}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={toneBadge[statusTone(row.isActive)]}>
                        {row.isActive ? t("adminLocations.active") : t("adminLocations.inactive")}
                      </Badge>
                    </TableCell>
                    {canManage ? (
                      <TableActionCell actionCount={3}>
                        <TableActionButton label={t("adminLocations.edit")} asChild>
                          <button type="button" onClick={() => openEdit(row)}>
                            <Edit className="size-3" />
                          </button>
                        </TableActionButton>
                        <TableActionButton
                          label={t("adminLocations.setAsDefault")}
                          disabled={!DEFAULTABLE_TYPES.has(row.type) || !row.isActive || row.isDefault}
                          loading={settingDefault === row.id}
                          onClick={() => void setDefaultLocation(row)}
                        >
                          <Star className="size-3" />
                        </TableActionButton>
                        <TableActionButton
                          variant={row.isActive ? "destructive" : "default"}
                          label={row.isActive ? t("Deactivate location", "إلغاء تنشيط الموقع") : t("Activate location", "تنشيط الموقع")}
                          disabled={row.isActive && FLOW_CRITICAL_CODES.has(row.code)}
                          loading={updatingStatus === row.id}
                          onClick={() => row.isActive ? setDeactivationTarget(row) : void updateLocationStatus(row, true)}
                        >
                          {row.isActive ? <PowerOff className="size-3" /> : <Power className="size-3" />}
                        </TableActionButton>
                      </TableActionCell>
                    ) : null}
                  </TableRow>
                ))}
                {rows.length === 0 ? (
                  <TableEmptyRow colSpan={canManage ? 7 : 6} message={t("adminLocations.empty")} />
                ) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="icon-sm" className="absolute end-3 top-3" aria-label={t("Close", "إغلاق")}>
                <X aria-hidden="true" />
              </Button>
            </DialogClose>
            <DialogHeader>
              <DialogTitle>{dialogMode === "create" ? t("adminLocations.newLocation") : t("adminLocations.editLocation")}</DialogTitle>
              <DialogDescription>{t("adminLocations.description")}</DialogDescription>
            </DialogHeader>

            {formError ? (
              <StatusBanner tone="danger" title={t("adminLocations.saveFailed")} description={formError} />
            ) : null}

            <div className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="location-code">{t("adminLocations.code")}</Label>
                  <Input
                    id="location-code"
                    value={form.code}
                    onChange={(event) => setField("code", event.target.value)}
                    disabled={dialogMode === "edit"}
                    className="font-mono uppercase"
                    dir="ltr"
                    placeholder="BRANCH-ZAMALEK"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location-type">{t("adminLocations.type")}</Label>
                  <Select value={form.type} onValueChange={(value) => setField("type", value as LocationType)} disabled={dialogMode === "edit"}>
                    <SelectTrigger id="location-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LOCATION_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>{backendValueLabel(type, t)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="location-name-en">{t("adminLocations.nameEn")}</Label>
                  <Input id="location-name-en" value={form.nameEn} onChange={(event) => setField("nameEn", event.target.value)} dir="ltr" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="location-name-ar">{t("adminLocations.nameAr")}</Label>
                  <Input id="location-name-ar" value={form.nameAr} onChange={(event) => setField("nameAr", event.target.value)} dir="rtl" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="location-address">{t("adminLocations.address")}</Label>
                <Textarea id="location-address" value={form.address} onChange={(event) => setField("address", event.target.value)} className="min-h-20 resize-none" />
              </div>

            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">{t("adminLocations.cancel")}</Button>
              </DialogClose>
              <Button type="button" disabled={submitting || !canManage} onClick={() => void submitForm()}>
                <Save className="size-3.5" />
                {t("adminLocations.save")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <DestructiveActionDialog
          open={deactivationTarget !== null}
          onOpenChange={(open) => { if (!open) setDeactivationTarget(null); }}
          title={t("Deactivate location", "إلغاء تنشيط الموقع")}
          description={t(
            `Deactivate ${deactivationTarget?.nameEn ?? "this location"}?`,
            `هل تريد إلغاء تنشيط ${deactivationTarget?.nameAr ?? "هذا الموقع"}؟`,
          )}
          consequence={t("New operations will no longer be assigned to this location.", "لن تُسند عمليات جديدة إلى هذا الموقع.")}
          cancelLabel={t("adminLocations.cancel")}
          confirmLabel={t("Deactivate", "إلغاء التنشيط")}
          pendingLabel={t("Deactivating…", "جارٍ إلغاء التنشيط…")}
          fallbackErrorMessage={t("Could not deactivate location.", "تعذر إلغاء تنشيط الموقع.")}
          onConfirm={async () => {
            if (!deactivationTarget) return;
            await updateLocationStatus(deactivationTarget, false);
            setDeactivationTarget(null);
          }}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
