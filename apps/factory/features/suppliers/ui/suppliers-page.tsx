"use client";

import * as React from "react";
import { Building2, Pencil, Plus, Power, PowerOff, RefreshCw } from "lucide-react";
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
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@maharaja/ui";
import {
  DataTableScroll,
  FieldError,
  PageContainer,
  PageHeader,
  SearchInput,
  StickyActionsCell,
  StickyActionsHead,
  TogglePill,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import type { Supplier } from "../domain/types";
import { useSuppliersList } from "../application/use-suppliers-list";
import { SupplierFormDialog } from "./supplier-form-dialog";
import { DeactivateSupplierDialog } from "./deactivate-supplier-dialog";

export function SuppliersPage() {
  const { t } = useFactoryTranslation();

  const [includeInactive, setIncludeInactive] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const list = useSuppliersList({ includeInactive });

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] = React.useState<"create" | "edit">("create");
  const [editTarget, setEditTarget] = React.useState<Supplier | null>(null);
  const [deactivateTarget, setDeactivateTarget] = React.useState<Supplier | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return list.items;
    return list.items.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q),
    );
  }, [list.items, search]);

  function openCreate() {
    setEditTarget(null);
    setDialogMode("create");
    setDialogOpen(true);
  }

  function openEdit(supplier: Supplier) {
    setEditTarget(supplier);
    setDialogMode("edit");
    setDialogOpen(true);
  }

  return (
    <PageContainer spacing="tight">
      <PageHeader
        icon={Building2}
        iconTone="info"
        title={t("suppliers.suppliers")}
        description={t("suppliers.manageSupplierRecords")}
        actions={
          <Button onClick={openCreate} size="sm" className="gap-1.5">
            <Plus className="size-4" />
            {t("suppliers.newSupplier")}
          </Button>
        }
      />

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("suppliers.searchByNameCodeOrEmail")}
            ariaLabel={t("suppliers.searchSuppliers")}
            className="h-9"
          />
        </div>
        <TogglePill
          label={t("suppliers.showInactive")}
          checked={includeInactive}
          onCheckedChange={setIncludeInactive}
        />
        <Button variant="ghost" size="icon" className="size-9 shrink-0 text-muted-foreground" onClick={list.reload} aria-label={t("suppliers.reload")}>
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
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-4 w-28 hidden sm:block" />
                  <Skeleton className="h-4 w-24 hidden md:block" />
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
                  <Building2 />
                </EmptyMedia>
                <EmptyTitle>{t("suppliers.noSuppliersFound")}</EmptyTitle>
                <EmptyDescription>
                  {search ? t("suppliers.tryADifferentSearchTerm") : t("suppliers.addYourFirstSupplierToGet")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="ps-4 w-32">{t("suppliers.code")}</TableHead>
                    <TableHead>{t("suppliers.name")}</TableHead>
                    <TableHead className="hidden md:table-cell">{t("suppliers.contactPerson")}</TableHead>
                    <TableHead className="hidden md:table-cell">{t("suppliers.phone")}</TableHead>
                    <TableHead className="hidden lg:table-cell">{t("suppliers.email_2")}</TableHead>
                    <TableHead className="w-28 text-center">{t("suppliers.status")}</TableHead>
                    <StickyActionsHead>{t("suppliers.actions")}</StickyActionsHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((supplier) => (
                    <TableRow key={supplier.id} className={!supplier.isActive ? "opacity-60" : undefined}>
                      <TableCell className="ps-4">
                        <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{supplier.code}</span>
                      </TableCell>
                      <TableCell className="font-medium">{supplier.name}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{supplier.contactPerson || "—"}</TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-sm tabular-nums text-muted-foreground" dir="ltr">
                        {supplier.phone || "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{supplier.email || "—"}</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={
                            supplier.isActive
                              ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
                              : "border-border text-muted-foreground"
                          }
                        >
                          {supplier.isActive ? t("suppliers.active") : t("suppliers.inactive")}
                        </Badge>
                      </TableCell>
                      <StickyActionsCell contentAlign="end">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className="text-muted-foreground hover:text-foreground"
                              onClick={() => openEdit(supplier)}
                              aria-label={t("suppliers.editSupplier_2")}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>{t("suppliers.editSupplier_2")}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className={
                                supplier.isActive
                                  ? "text-muted-foreground hover:text-destructive"
                                  : "text-muted-foreground hover:text-foreground"
                              }
                              onClick={() => setDeactivateTarget(supplier)}
                              aria-label={
                                supplier.isActive
                                  ? t("suppliers.deactivateSupplier_2")
                                  : t("suppliers.activateSupplier")
                              }
                            >
                              {supplier.isActive ? <PowerOff className="size-3.5" /> : <Power className="size-3.5" />}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {supplier.isActive ? t("suppliers.deactivateSupplier_2") : t("suppliers.activateSupplier")}
                          </TooltipContent>
                        </Tooltip>
                      </StickyActionsCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DataTableScroll>
          )}
        </CardContent>
      </Card>

      {list.status === "ready" && list.items.length > 0 ? (
        <p className="text-xs text-muted-foreground ps-1">
          {t(
            `Showing ${filtered.length} of ${list.items.length} supplier${list.items.length !== 1 ? "s" : ""}`,
            `عرض ${filtered.length} من ${list.items.length} مورد`,
          )}
        </p>
      ) : null}

      <SupplierFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={dialogMode}
        target={editTarget}
        onCreate={list.create}
        onUpdate={list.update}
        t={t}
      />

      <DeactivateSupplierDialog
        target={deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={(id) => (deactivateTarget?.isActive ? list.deactivate(id) : list.activate(id))}
        t={t}
      />
    </PageContainer>
  );
}
