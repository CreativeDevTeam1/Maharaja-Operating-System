"use client";

import * as React from "react";
import { Package, Pencil, Plus, Power, PowerOff, Search } from "lucide-react";
import { useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeaderLayout,
  Input,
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
  TableStateRow,
} from "@maharaja/ui";
import {
  DataTableScroll,
  PageContainer,
  PageHeader,

  TableActionCell,
  TableActionHead,
  TableActionButton,
  TablePagination,
} from "@/components";
import { useFactoryTranslation, usePagination } from "../../../lib";
import { useSkusList } from "../application/use-skus-list";
import { useSkuLookups } from "../application/use-sku-lookups";
import { classificationColor, classificationLabel } from "../domain/classifications";
import type { Sku } from "../domain/types";
import { SkuFormDialog } from "./sku-form-dialog";
import { DeactivateSkuDialog } from "./deactivate-sku-dialog";

type SkuStatusFilter = "active" | "inactive" | "all";

export function SkusPage() {
  const { t, language } = useFactoryTranslation();
  const { user } = useSession();

  const [status, setStatus] = React.useState<SkuStatusFilter>("active");
  const [search, setSearch] = React.useState("");

  const list = useSkusList({
    // "active" is served by the list query itself; the other views need the
    // inactive records loaded before they can be narrowed client-side.
    includeInactive: status !== "active",
    classification: undefined,
  });
  const { unitsOfMeasure, categories } = useSkuLookups();
  const [category, setCategory] = React.useState("all");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] = React.useState<"create" | "edit">("create");
  const [editTarget, setEditTarget] = React.useState<Sku | null>(null);
  const [deactivateTarget, setDeactivateTarget] = React.useState<Sku | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.items.filter((s) => {
      if (status === "inactive" && s.isActive) return false;
      if (category !== "all" && (s.categoryCode || "none") !== category) return false;
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.nameAr.includes(q)
      );
    });
  }, [list.items, search, status, category]);
  const pagination = usePagination(filtered);

  function openCreate() {
    setEditTarget(null);
    setDialogMode("create");
    setDialogOpen(true);
  }

  function openEdit(sku: Sku) {
    setEditTarget(sku);
    setDialogMode("edit");
    setDialogOpen(true);
  }

  return (
    <PageContainer spacing="tight">
      <PageHeader
        icon={Package}
        iconTone="info"
        title={t("skus.skus")}
        description={t("skus.manageStockKeepingUnits")}
        actions={
          <Button onClick={openCreate} size="sm" className="gap-1.5">
            <Plus className="size-4" />
            {t("skus.newSku")}
          </Button>
        }
      />

      <Card>
        <CardHeaderLayout
          title={t("skus.skus")}
          description={t("skus.manageStockKeepingUnits")}
          controlsLabel={t("skus.searchSkus")}
          controls={
            <>
              <div className="relative min-w-56">
                <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  className="h-9 ps-9"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("skus.searchByNameOrCode")}
                  aria-label={t("skus.searchSkus")}
                />
              </div>
              <div className="min-w-48">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-9" aria-label={t("stockFilters.category")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("stockFilters.allCategories")}</SelectItem>
                    <SelectItem value="none">{t("stockFilters.uncategorized")}</SelectItem>
                    {categories.map((item) => (
                      <SelectItem key={item.code} value={item.code}>{item.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-40">
                <Select value={status} onValueChange={(value) => setStatus(value as SkuStatusFilter)}>
                  <SelectTrigger className="h-9" aria-label={t("skus.statusFilter")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t("skus.activeOnly")}</SelectItem>
                    <SelectItem value="inactive">{t("skus.inactiveOnly")}</SelectItem>
                    <SelectItem value="all">{t("skus.allStatuses")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          }
        />
        <CardContent className="p-0">
            <DataTableScroll>
              <Table className="[&_td]:text-center [&_th]:text-center">
                <TableHeader>
                  <TableRow>
                    {language === "ar" ? (
                      <>
                        <TableHead className="ps-4">{t("skus.arabicName")}</TableHead>
                        <TableHead className="hidden sm:table-cell">{t("skus.englishName")}</TableHead>
                        <TableHead className="w-32">{t("skus.code")}</TableHead>
                      </>
                    ) : (
                      <>
                        <TableHead className="ps-4 w-32">{t("skus.code")}</TableHead>
                        <TableHead>{t("skus.englishName")}</TableHead>
                        <TableHead className="hidden sm:table-cell">{t("skus.arabicName")}</TableHead>
                      </>
                    )}
                    <TableHead className="hidden md:table-cell w-36">{t("skus.classification")}</TableHead>
                    <TableHead className="hidden lg:table-cell w-40">{t("skus.category")}</TableHead>
                    <TableHead className="hidden md:table-cell w-24">{t("skus.unit")}</TableHead>
                    <TableHead className="w-28 text-center">{t("skus.status")}</TableHead>
                    <TableActionHead actionCount={3}>{t("skus.actions")}</TableActionHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.status === "loading" ? (
                    <TableStateRow colSpan={8} state="loading">{t("common.loadingRows")}</TableStateRow>
                  ) : null}
                  {list.status === "error" ? (
                    <TableStateRow colSpan={8} state="error">{list.error}</TableStateRow>
                  ) : null}
                  {list.status === "ready" && filtered.length === 0 ? (
                    <TableStateRow colSpan={8}>
                      <p className="font-medium text-foreground">{t("skus.noSkusFound")}</p>
                      <p className="mt-1 text-xs">
                        {search
                          ? t("skus.tryAdjustingYourFilters")
                          : t("skus.addYourFirstSkuToGet")}
                      </p>
                    </TableStateRow>
                  ) : null}
                  {list.status === "ready" ? pagination.pageItems.map((sku) => (
                    <TableRow key={sku.id} className={!sku.isActive ? "opacity-60" : undefined}>
                      {language === "ar" ? (
                        <>
                          <TableCell className="ps-4 font-medium"><span dir="rtl">{sku.nameAr}</span></TableCell>
                          <TableCell className="hidden sm:table-cell text-muted-foreground" dir="ltr">{sku.nameEn}</TableCell>
                          <TableCell>
                            <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{sku.code}</span>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell className="ps-4">
                            <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{sku.code}</span>
                          </TableCell>
                          <TableCell className="font-medium">{sku.nameEn}</TableCell>
                          <TableCell className="hidden sm:table-cell text-muted-foreground">
                            <span dir="rtl">{sku.nameAr}</span>
                          </TableCell>
                        </>
                      )}
                      <TableCell className="hidden md:table-cell">
                        <Badge variant="outline" className={classificationColor(sku.classification)}>
                          {classificationLabel(sku.classification, language)}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                        {sku.categoryName ?? "—"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {t(`skus.unit.${sku.unitOfMeasure}`)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={
                            sku.isActive
                              ? "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground"
                              : "border-border text-muted-foreground"
                          }
                        >
                          {sku.isActive ? t("skus.active") : t("skus.inactive")}
                        </Badge>
                      </TableCell>
                      <TableActionCell actionCount={3}>
                        <TableActionButton label={t("skus.editSku")} onClick={() => openEdit(sku)}>
                          <Pencil className="size-3" />
                        </TableActionButton>
                        <TableActionButton
                          label={t("skus.activateSku")}
                          disabled={sku.isActive}
                          onClick={() => setDeactivateTarget(sku)}
                        >
                          <Power className="size-3" />
                        </TableActionButton>
                        <TableActionButton
                          label={t("skus.deactivateSku_2")}
                          variant="destructive"
                          disabled={!sku.isActive}
                          onClick={() => setDeactivateTarget(sku)}
                        >
                          <PowerOff className="size-3" />
                        </TableActionButton>
                      </TableActionCell>
                    </TableRow>
                  )) : null}
                </TableBody>
              </Table>
            </DataTableScroll>
            <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} disabled={list.status !== "ready"} />
        </CardContent>
      </Card>

      <SkuFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={dialogMode}
        target={editTarget}
        unitsOfMeasure={unitsOfMeasure}
        categories={categories}
        language={language}
        canSetDeviationStandards={user?.role === "general_manager"}
        onCreate={list.create}
        onUpdate={list.update}
        t={t}
      />

      <DeactivateSkuDialog
        target={deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={(id) => (deactivateTarget?.isActive ? list.deactivate(id) : list.activate(id))}
        t={t}
      />
    </PageContainer>
  );
}
