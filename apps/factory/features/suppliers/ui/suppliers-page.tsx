"use client";

import * as React from "react";
import { Building2, Pencil, Plus, PowerOff, RefreshCw, Search } from "lucide-react";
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
  Input,
  Skeleton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useLanguagePreference,
} from "@maharaja/ui";
import type { Supplier } from "../domain/types";
import { useSuppliersList } from "../application/use-suppliers-list";
import { FieldError } from "./field-error";
import { SupplierFormDialog } from "./supplier-form-dialog";
import { DeactivateSupplierDialog } from "./deactivate-supplier-dialog";

export function SuppliersPage() {
  const { language } = useLanguagePreference();
  const isRtl = language === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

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
    <div className="p-3 sm:p-4 lg:p-6 space-y-3 sm:space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center size-9 rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Building2 className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight">{t("Suppliers", "الموردون")}</h1>
            <p className="text-xs text-muted-foreground">{t("Manage supplier records", "إدارة بيانات الموردين")}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
          <Button onClick={openCreate} size="sm" className="gap-1.5">
            <Plus className="size-4" />
            {t("New Supplier", "مورد جديد")}
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("Search by name, code or email…", "بحث بالاسم أو الرمز…")}
            className="ps-8 h-9"
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground shrink-0">
          <Switch id="suppliers-inactive-toggle" checked={includeInactive} onCheckedChange={setIncludeInactive} />
          <label htmlFor="suppliers-inactive-toggle" className="cursor-pointer select-none">
            {t("Show inactive", "عرض غير النشطين")}
          </label>
        </div>
        <Button variant="ghost" size="icon" className="size-9 shrink-0 text-muted-foreground" onClick={list.reload} aria-label={t("Reload", "إعادة تحميل")}>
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
                <EmptyTitle>{t("No suppliers found", "لا يوجد موردون")}</EmptyTitle>
                <EmptyDescription>
                  {search ? t("Try a different search term.", "جرّب بحثًا مختلفًا.") : t("Add your first supplier to get started.", "أضف أول مورد للبدء.")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-0 hover:bg-transparent">
                  <TableHead className="ps-4 w-32">{t("Code", "الرمز")}</TableHead>
                  <TableHead>{t("Name", "الاسم")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("Contact Person", "جهة الاتصال")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("Phone", "الهاتف")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("Email", "البريد")}</TableHead>
                  <TableHead className="w-28 text-center">{t("Status", "الحالة")}</TableHead>
                  <TableHead className="w-20 pe-4 text-end">{t("Actions", "إجراءات")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((supplier) => (
                  <TableRow key={supplier.id} className={!supplier.isActive ? "opacity-60" : undefined}>
                    <TableCell className="ps-2 sm:ps-2.5 lg:ps-4">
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
                        {supplier.isActive ? t("Active", "نشط") : t("Inactive", "غير نشط")}
                      </Badge>
                    </TableCell>
                    <TableCell className="pe-2 sm:pe-2.5 lg:pe-4">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-foreground"
                          onClick={() => openEdit(supplier)}
                          aria-label={t("Edit supplier", "تعديل المورد")}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        {supplier.isActive ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeactivateTarget(supplier)}
                            aria-label={t("Deactivate supplier", "تعطيل المورد")}
                          >
                            <PowerOff className="size-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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
        onConfirm={list.deactivate}
        t={t}
      />
    </div>
  );
}
