"use client";

import * as React from "react";
import { Building2, Pencil, Plus, Power, PowerOff } from "lucide-react";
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
import type { Supplier } from "../domain/types";
import { useSuppliersList } from "../application/use-suppliers-list";
import { SupplierFormDialog } from "./supplier-form-dialog";
import { DeactivateSupplierDialog } from "./deactivate-supplier-dialog";

type SupplierStatusFilter = "active" | "inactive" | "all";

export function SuppliersPage() {
  const { t } = useFactoryTranslation();

  const [status, setStatus] = React.useState<SupplierStatusFilter>("active");
  const [search, setSearch] = React.useState("");
  // "active" is served by the list query itself; the other views need the
  // inactive records loaded before they can be narrowed client-side.
  const list = useSuppliersList({ includeInactive: status !== "active" });

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] = React.useState<"create" | "edit">("create");
  const [editTarget, setEditTarget] = React.useState<Supplier | null>(null);
  const [deactivateTarget, setDeactivateTarget] = React.useState<Supplier | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.items.filter((s) => {
      if (status === "inactive" && s.isActive) return false;
      if (!q) return true;
      // contactPerson/email arrive as null from the API for some suppliers.
      return [s.code, s.name, s.contactPerson, s.email, s.phone].some((field) =>
        field?.toLowerCase().includes(q),
      );
    });
  }, [list.items, search, status]);
  const pagination = usePagination(filtered);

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

      <Card>
        <CardHeaderLayout
          title={t("suppliers.suppliers")}
          description={t("suppliers.manageSupplierRecords")}
          controlsLabel={t("suppliers.searchSuppliers")}
          controls={
            <>
              <div className="w-full sm:w-64">
                <Input
                  type="search"
                  inputMode="search"
                  className="h-9"
                  placeholder={t("suppliers.searchByNameCodeOrEmail")}
                  aria-label={t("suppliers.searchSuppliers")}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <div className="w-full sm:w-44">
                <Select value={status} onValueChange={(value) => setStatus(value as SupplierStatusFilter)}>
                  <SelectTrigger className="h-9" aria-label={t("suppliers.statusFilter")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t("suppliers.activeOnly")}</SelectItem>
                    <SelectItem value="inactive">{t("suppliers.inactiveOnly")}</SelectItem>
                    <SelectItem value="all">{t("suppliers.allStatuses")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          }
        />
        <CardContent className="p-0">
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
                    <TableActionHead actionCount={3}>{t("suppliers.actions")}</TableActionHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.status === "loading" ? (
                    <TableStateRow colSpan={7} state="loading">{t("common.loadingRows")}</TableStateRow>
                  ) : null}
                  {list.status === "error" ? (
                    <TableStateRow colSpan={7} state="error">{list.error}</TableStateRow>
                  ) : null}
                  {list.status === "ready" && filtered.length === 0 ? (
                    <TableStateRow colSpan={7}>
                      <p className="font-medium text-foreground">{t("suppliers.noSuppliersFound")}</p>
                      <p className="mt-1 text-xs">
                        {search ? t("suppliers.tryADifferentSearchTerm") : t("suppliers.addYourFirstSupplierToGet")}
                      </p>
                    </TableStateRow>
                  ) : null}
                  {list.status === "ready" ? pagination.pageItems.map((supplier) => (
                    <TableRow key={supplier.id} className={!supplier.isActive ? "opacity-60" : undefined}>
                      <TableCell className="ps-4">
                        <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{supplier.code}</span>
                      </TableCell>
                      <TableCell className="font-medium">{supplier.name}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{supplier.contactPerson || "—"}</TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-sm tabular-nums text-muted-foreground">
                        {supplier.phone || "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{supplier.email || "—"}</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={
                            supplier.isActive
                              ? "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground"
                              : "border-border text-muted-foreground"
                          }
                        >
                          {supplier.isActive ? t("suppliers.active") : t("suppliers.inactive")}
                        </Badge>
                      </TableCell>
                      <TableActionCell actionCount={3}>
                        <TableActionButton
                          label={t("suppliers.editSupplier_2")}
                          onClick={() => openEdit(supplier)}
                        >
                          <Pencil className="size-3" />
                        </TableActionButton>
                        <TableActionButton
                          label={t("suppliers.activateSupplier")}
                          disabled={supplier.isActive}
                          onClick={() => setDeactivateTarget(supplier)}
                        >
                          <Power className="size-3" />
                        </TableActionButton>
                        <TableActionButton
                          label={t("suppliers.deactivateSupplier_2")}
                          variant="destructive"
                          disabled={!supplier.isActive}
                          onClick={() => setDeactivateTarget(supplier)}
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
