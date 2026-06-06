"use client";

import { useCallback, useEffect, useState } from "react";
import { MapPin, RefreshCw } from "lucide-react";
import type { LocationResponse } from "@maharaja/api/factory";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Badge,
  Button,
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
} from "@maharaja/ui";
import {
  DataTableScroll,
  FilterBar,
  FilterField,
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  TableEmptyRow,
} from "@/components";
import { toneBadge, useFactoryTranslation } from "@/lib";
import { locationsApi } from "@/lib/api";

const LOCATION_TYPES = ["Factory", "Kitchen", "Branch", "Virtual"] as const;
type LocationType = (typeof LOCATION_TYPES)[number];

function typeTone(type: string) {
  if (type === "Kitchen") return "info";
  if (type === "Branch") return "primary";
  if (type === "Factory") return "success";
  return "default";
}

type PageState =
  | { status: "loading"; rows: LocationResponse[] }
  | { status: "ready"; rows: LocationResponse[] }
  | { status: "error"; rows: LocationResponse[]; error: string };

export function AdminLocationsPage() {
  const { t } = useFactoryTranslation();
  const [state, setState] = useState<PageState>({ status: "loading", rows: [] });
  const [typeFilter, setTypeFilter] = useState<LocationType | "all">("all");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const rows = await locationsApi.list({ limit: 200 });
      setState({ status: "ready", rows });
    } catch (cause) {
      setState({
        status: "error",
        rows: [],
        error: cause instanceof Error ? cause.message : "Failed to load locations.",
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}>
        <PageError
          title={t("adminLocations.loadFailed", "Failed to load locations")}
          message={state.error}
        />
      </ProtectedRoute>
    );
  }

  const filtered = state.rows.filter((row) => {
    if (typeFilter !== "all" && row.type !== typeFilter) return false;
    if (activeFilter === "active" && !row.isActive) return false;
    if (activeFilter === "inactive" && row.isActive) return false;
    return true;
  });

  const totalLocations = state.rows.length;
  const activeCount = state.rows.filter((r) => r.isActive).length;
  const branchCount = state.rows.filter((r) => r.type === "Branch").length;

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "factory_admin"] }}>
      <PageContainer>
        <PageHeader
          icon={MapPin}
          iconTone="default"
          title={t("adminLocations.title", "Locations")}
          description={t(
            "adminLocations.description",
            "All configured inventory locations: factory warehouse, kitchens, branches, and virtual nodes. Read-only view."
          )}
          actions={
            <Button
              size="sm"
              variant="outline"
              disabled={refreshing}
              onClick={() => void load()}
              aria-label={t("adminLocations.refresh", "Refresh locations")}
            >
              <RefreshCw className="size-3.5" />
              {t("adminLocations.refresh", "Refresh")}
            </Button>
          }
        />

        <MiniKpiGrid>
          <MiniKpi
            icon={MapPin}
            label={t("adminLocations.total", "Total locations")}
            value={String(totalLocations)}
            tone="default"
          />
          <MiniKpi
            icon={MapPin}
            label={t("adminLocations.active", "Active")}
            value={String(activeCount)}
            tone="success"
          />
          <MiniKpi
            icon={MapPin}
            label={t("adminLocations.branches", "Branch locations")}
            value={String(branchCount)}
            tone="primary"
          />
        </MiniKpiGrid>

        <SectionCard
          icon={MapPin}
          title={t("adminLocations.allLocations", "All Locations")}
          description={t("adminLocations.allLocationsDesc", "Factory, kitchen, branch, and virtual locations registered in the system.")}
          contentPadding="bare"
        >
          <FilterBar
            primary={
              <>
                <FilterField label={t("adminLocations.filterType", "Type")} size="sm">
                  <Select
                    value={typeFilter}
                    onValueChange={(v) => setTypeFilter(v as LocationType | "all")}
                  >
                    <SelectTrigger aria-label={t("adminLocations.filterType", "Type")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("adminLocations.allTypes", "All types")}</SelectItem>
                      {LOCATION_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FilterField>
                <FilterField label={t("adminLocations.filterActive", "Status")} size="sm">
                  <Select
                    value={activeFilter}
                    onValueChange={(v) => setActiveFilter(v as "all" | "active" | "inactive")}
                  >
                    <SelectTrigger aria-label={t("adminLocations.filterActive", "Status")}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("adminLocations.allStatuses", "All statuses")}</SelectItem>
                      <SelectItem value="active">{t("adminLocations.activeOnly", "Active only")}</SelectItem>
                      <SelectItem value="inactive">{t("adminLocations.inactiveOnly", "Inactive only")}</SelectItem>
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
                  <TableHead className="ps-4">{t("adminLocations.code", "Code")}</TableHead>
                  <TableHead>{t("adminLocations.name", "Name")}</TableHead>
                  <TableHead>{t("adminLocations.type", "Type")}</TableHead>
                  <TableHead>{t("adminLocations.address", "Address")}</TableHead>
                  <TableHead>{t("adminLocations.default", "Default")}</TableHead>
                  <TableHead>{t("adminLocations.status", "Status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-mono text-xs font-semibold">{row.code}</TableCell>
                    <TableCell>
                      <div className="font-medium">{row.nameEn}</div>
                      {row.nameAr ? (
                        <div className="text-xs text-muted-foreground" dir="rtl">
                          {row.nameAr}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={toneBadge[typeTone(row.type)]}>
                        {row.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.address ?? "—"}
                    </TableCell>
                    <TableCell>
                      {row.isDefault ? (
                        <Badge variant="outline" className={toneBadge["info"]}>
                          {t("adminLocations.default", "Default")}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={toneBadge[row.isActive ? "success" : "default"]}
                      >
                        {row.isActive
                          ? t("adminLocations.active", "Active")
                          : t("adminLocations.inactive", "Inactive")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 ? (
                  <TableEmptyRow
                    colSpan={6}
                    message={t("adminLocations.empty", "No locations match the selected filters.")}
                  />
                ) : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
