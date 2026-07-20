"use client";

import * as React from "react";
import { Package, Pencil, Plus, Power, PowerOff, RefreshCw } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  DataTableScroll,
  FieldError,
  PageContainer,
  PageHeader,
  SearchInput,
  StickyActionsCell,
  StickyActionsHead,
  TableActionButton,
  TablePagination,
  TogglePill,
} from "@/components";
import { useFactoryTranslation, usePagination } from "../../../lib";
import { useSkusList } from "../application/use-skus-list";
import { useSkuLookups } from "../application/use-sku-lookups";
import { classificationColor, classificationLabel } from "../domain/classifications";
import type { Sku } from "../domain/types";
import { SkuFormDialog } from "./sku-form-dialog";
import { DeactivateSkuDialog } from "./deactivate-sku-dialog";

export function SkusPage() {
  const { t, language } = useFactoryTranslation();

  const [includeInactive, setIncludeInactive] = React.useState(false);
  const [classFilter, setClassFilter] = React.useState("all");
  const [search, setSearch] = React.useState("");

  const list = useSkusList({
    includeInactive,
    classification: classFilter === "all" ? undefined : classFilter,
  });
  const { classifications, suppliers } = useSkuLookups();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] = React.useState<"create" | "edit">("create");
  const [editTarget, setEditTarget] = React.useState<Sku | null>(null);
  const [deactivateTarget, setDeactivateTarget] = React.useState<Sku | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return list.items;
    return list.items.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.nameAr.includes(q) ||
        (s.supplierName ?? "").toLowerCase().includes(q),
    );
  }, [list.items, search]);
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

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("skus.searchByNameOrCode")}
            ariaLabel={t("skus.searchSkus")}
            className="h-9"
          />
        </div>

        <Select value={classFilter} onValueChange={setClassFilter}>
          <SelectTrigger className="h-9 w-40 shrink-0" aria-label={t("skus.classificationFilter")}>
            <SelectValue placeholder={t("skus.allTypes")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("skus.allTypes")}</SelectItem>
            {classifications.map((cls) => (
              <SelectItem key={cls} value={cls}>
                {classificationLabel(cls, language)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <TogglePill
          label={t("skus.showInactive")}
          checked={includeInactive}
          onCheckedChange={setIncludeInactive}
        />

        <Button variant="ghost" size="icon" className="size-9 shrink-0 text-muted-foreground" onClick={list.reload} aria-label={t("skus.reload")}>
          <RefreshCw className="size-4" />
        </Button>
      </div>

      {list.error ? <FieldError message={list.error} /> : null}

      <Card>
        <CardContent className="p-0">
          {list.status === "loading" ? (
            <div className="divide-y divide-border/60">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 sm:py-3.5">
                  <Skeleton className="h-4 w-20 shrink-0" />
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-4 w-28 hidden sm:block" />
                  <Skeleton className="h-5 w-20 rounded-full hidden md:block" />
                  <div className="ms-auto flex gap-2">
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-7 w-7 rounded-md hidden sm:block" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <Empty className="border-0">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Package />
                </EmptyMedia>
                <EmptyTitle>{t("skus.noSkusFound")}</EmptyTitle>
                <EmptyDescription>
                  {search || classFilter !== "all"
                    ? t("skus.tryAdjustingYourFilters")
                    : t("skus.addYourFirstSkuToGet")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="ps-4 w-32">{t("skus.code")}</TableHead>
                    <TableHead>{t("skus.englishName")}</TableHead>
                    <TableHead className="hidden sm:table-cell">{t("skus.arabicName")}</TableHead>
                    <TableHead className="hidden md:table-cell w-36">{t("skus.classification")}</TableHead>
                    <TableHead className="hidden md:table-cell w-24">{t("skus.unit")}</TableHead>
                    <TableHead className="hidden lg:table-cell">{t("skus.supplier")}</TableHead>
                    <TableHead className="w-28 text-center">{t("skus.status")}</TableHead>
                    <StickyActionsHead>{t("skus.actions")}</StickyActionsHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.pageItems.map((sku) => (
                    <TableRow key={sku.id} className={!sku.isActive ? "opacity-60" : undefined}>
                      <TableCell className="ps-4">
                        <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{sku.code}</span>
                      </TableCell>
                      <TableCell className="font-medium">{sku.nameEn}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">
                        <span dir="rtl">{sku.nameAr}</span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant="outline" className={classificationColor(sku.classification)}>
                          {classificationLabel(sku.classification, language)}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-sm tabular-nums text-muted-foreground">{sku.unitOfMeasure}</TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{sku.supplierName || "—"}</TableCell>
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
                      <StickyActionsCell>
                        <TableActionButton label={t("skus.editSku")} onClick={() => openEdit(sku)}>
                          <Pencil className="size-3" />
                        </TableActionButton>
                        <TableActionButton
                          label={sku.isActive ? t("skus.deactivateSku_2") : t("skus.activateSku")}
                          variant={sku.isActive ? "destructive" : "outline"}
                          onClick={() => setDeactivateTarget(sku)}
                        >
                          {sku.isActive ? <PowerOff className="size-3" /> : <Power className="size-3" />}
                        </TableActionButton>
                      </StickyActionsCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableScroll>
            <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <SkuFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={dialogMode}
        target={editTarget}
        classifications={classifications}
        suppliers={suppliers}
        language={language}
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
