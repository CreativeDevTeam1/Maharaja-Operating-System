"use client";

import * as React from "react";
import { Package, Pencil, Plus, PowerOff, RefreshCw, Search } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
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
import { useSkusList } from "../application/use-skus-list";
import { useSkuLookups } from "../application/use-sku-lookups";
import { classificationColor, classificationLabel } from "../domain/classifications";
import type { Sku } from "../domain/types";
import { FieldError } from "./field-error";
import { SkuFormDialog } from "./sku-form-dialog";
import { DeactivateSkuDialog } from "./deactivate-sku-dialog";

type LanguageCode = "en" | "ar";

export function SkusPage() {
  const { language } = useLanguagePreference();
  const lang: LanguageCode = language === "ar" ? "ar" : "en";
  const t = React.useCallback((en: string, ar: string) => (lang === "ar" ? ar : en), [lang]);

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
    <div className="p-3 sm:p-4 lg:p-6 space-y-3 sm:space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center size-9 rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Package className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight">{t("SKUs", "الوحدات")}</h1>
            <p className="text-xs text-muted-foreground">{t("Manage stock keeping units", "إدارة وحدات حفظ المخزون")}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
          <Button onClick={openCreate} size="sm" className="gap-1.5">
            <Plus className="size-4" />
            {t("New SKU", "وحدة جديدة")}
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("Search by name or code…", "بحث بالاسم أو الرمز…")}
            className="ps-8 h-9"
          />
        </div>

        <Select value={classFilter} onValueChange={setClassFilter}>
          <SelectTrigger className="h-9 w-40 shrink-0" aria-label={t("Classification filter", "فلتر التصنيف")}>
            <SelectValue placeholder={t("All types", "كل التصنيفات")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("All types", "كل التصنيفات")}</SelectItem>
            {classifications.map((cls) => (
              <SelectItem key={cls} value={cls}>
                {classificationLabel(cls, lang)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2 text-sm text-muted-foreground shrink-0">
          <Switch id="skus-inactive-toggle" checked={includeInactive} onCheckedChange={setIncludeInactive} />
          <label htmlFor="skus-inactive-toggle" className="cursor-pointer select-none">
            {t("Show inactive", "عرض غير النشطة")}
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
                <EmptyTitle>{t("No SKUs found", "لا توجد وحدات")}</EmptyTitle>
                <EmptyDescription>
                  {search || classFilter !== "all"
                    ? t("Try adjusting your filters.", "جرّب تعديل الفلاتر.")
                    : t("Add your first SKU to get started.", "أضف أول وحدة للبدء.")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-0 hover:bg-transparent">
                  <TableHead className="ps-4 w-32">{t("Code", "الرمز")}</TableHead>
                  <TableHead>{t("English Name", "الاسم الإنجليزي")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("Arabic Name", "الاسم العربي")}</TableHead>
                  <TableHead className="hidden md:table-cell w-36">{t("Classification", "التصنيف")}</TableHead>
                  <TableHead className="hidden md:table-cell w-24">{t("Unit", "الوحدة")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("Supplier", "المورد")}</TableHead>
                  <TableHead className="w-28 text-center">{t("Status", "الحالة")}</TableHead>
                  <TableHead className="w-20 pe-4 text-end">{t("Actions", "إجراءات")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((sku) => (
                  <TableRow key={sku.id} className={!sku.isActive ? "opacity-60" : undefined}>
                    <TableCell className="ps-2 sm:ps-2.5 lg:ps-4">
                      <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{sku.code}</span>
                    </TableCell>
                    <TableCell className="font-medium">{sku.nameEn}</TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground" dir="rtl">
                      {sku.nameAr}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline" className={classificationColor(sku.classification)}>
                        {classificationLabel(sku.classification, lang)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-sm tabular-nums text-muted-foreground">{sku.unitOfMeasure}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{sku.supplierName || "—"}</TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={
                          sku.isActive
                            ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
                            : "border-border text-muted-foreground"
                        }
                      >
                        {sku.isActive ? t("Active", "نشط") : t("Inactive", "غير نشط")}
                      </Badge>
                    </TableCell>
                    <TableCell className="pe-2 sm:pe-2.5 lg:pe-4">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-foreground"
                          onClick={() => openEdit(sku)}
                          aria-label={t("Edit SKU", "تعديل الوحدة")}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        {sku.isActive ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeactivateTarget(sku)}
                            aria-label={t("Deactivate SKU", "تعطيل الوحدة")}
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
            `Showing ${filtered.length} of ${list.items.length} SKU${list.items.length !== 1 ? "s" : ""}`,
            `عرض ${filtered.length} من ${list.items.length} وحدة`,
          )}
        </p>
      ) : null}

      <SkuFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={dialogMode}
        target={editTarget}
        classifications={classifications}
        suppliers={suppliers}
        language={lang}
        onCreate={list.create}
        onUpdate={list.update}
        t={t}
      />

      <DeactivateSkuDialog target={deactivateTarget} onClose={() => setDeactivateTarget(null)} onConfirm={list.deactivate} t={t} />
    </div>
  );
}
