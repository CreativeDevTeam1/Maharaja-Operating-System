"use client"

import * as React from "react"
import {
  Package,
  Plus,
  Search,
  Pencil,
  PowerOff,
  RefreshCw,
  AlertCircle,
} from "lucide-react"
import {
  Card,
  CardContent,
  Badge,
  Button,
  Input,
  Label,
  Skeleton,
  Switch,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Spinner,
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  useLanguagePreference,
} from "@maharaja/ui"
import {
  skusApi,
  suppliersApi,
  type Sku,
  type SkuCreate,
  type Supplier,
} from "../../../lib/api"

const CLASSIFICATION_COLORS: Record<string, string> = {
  Raw: "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  Packaging: "border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  Finished: "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
  Consumable: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
}

const EMPTY_FORM: SkuCreate = {
  code: "",
  nameEn: "",
  nameAr: "",
  classification: "",
  unitOfMeasure: "",
  supplierId: null,
}

function FieldError({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
      <AlertCircle className="size-4 shrink-0" />
      {msg}
    </div>
  )
}

export default function SkusPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  // List state
  const [skus, setSkus] = React.useState<Sku[]>([])
  const [suppliers, setSuppliers] = React.useState<Supplier[]>([])
  const [classifications, setClassifications] = React.useState<string[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [includeInactive, setIncludeInactive] = React.useState(false)
  const [classFilter, setClassFilter] = React.useState<string>("all")
  const [search, setSearch] = React.useState("")

  // Create / edit dialog
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [dialogMode, setDialogMode] = React.useState<"create" | "edit">("create")
  const [editTarget, setEditTarget] = React.useState<Sku | null>(null)
  const [form, setForm] = React.useState<SkuCreate>(EMPTY_FORM)
  const [formLoading, setFormLoading] = React.useState(false)
  const [formError, setFormError] = React.useState<string | null>(null)

  // Deactivate dialog
  const [deactivateTarget, setDeactivateTarget] = React.useState<Sku | null>(null)
  const [deactivating, setDeactivating] = React.useState(false)
  const [deactivateError, setDeactivateError] = React.useState<string | null>(null)

  const loadSkus = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await skusApi.list({
        includeInactive,
        classification: classFilter !== "all" ? classFilter : undefined,
      })
      setSkus(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load SKUs")
    } finally {
      setLoading(false)
    }
  }, [includeInactive, classFilter])

  // Load classifications + active suppliers once
  React.useEffect(() => {
    Promise.all([
      skusApi.classifications().catch(() => ["Raw", "Packaging", "Finished", "Consumable"]),
      suppliersApi.list({ includeInactive: false }).catch(() => []),
    ]).then(([cls, sups]) => {
      setClassifications(cls)
      setSuppliers(sups)
    })
  }, [])

  React.useEffect(() => { loadSkus() }, [loadSkus])

  const filtered = React.useMemo(() => {
    const q = search.toLowerCase()
    if (!q) return skus
    return skus.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.nameAr.includes(q) ||
        (s.supplierName ?? "").toLowerCase().includes(q),
    )
  }, [skus, search])

  function openCreate() {
    setDialogMode("create")
    setEditTarget(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setDialogOpen(true)
  }

  function openEdit(s: Sku) {
    setDialogMode("edit")
    setEditTarget(s)
    setForm({
      code: s.code,
      nameEn: s.nameEn,
      nameAr: s.nameAr,
      classification: s.classification,
      unitOfMeasure: s.unitOfMeasure,
      supplierId: s.supplierId,
    })
    setFormError(null)
    setDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.code.trim() || !form.nameEn.trim() || !form.nameAr.trim()) {
      setFormError(t("Code, English name, and Arabic name are required.", "الرمز والاسم الإنجليزي والعربي مطلوبة."))
      return
    }
    if (!form.classification) {
      setFormError(t("Classification is required.", "التصنيف مطلوب."))
      return
    }
    if (!form.unitOfMeasure.trim()) {
      setFormError(t("Unit of measure is required.", "وحدة القياس مطلوبة."))
      return
    }
    setFormLoading(true)
    setFormError(null)
    try {
      if (dialogMode === "create") {
        const created = await skusApi.create(form)
        setSkus((prev) => [created, ...prev])
      } else if (editTarget) {
        const updated = await skusApi.update(editTarget.id, {
          nameEn: form.nameEn,
          nameAr: form.nameAr,
          unitOfMeasure: form.unitOfMeasure,
          supplierId: form.supplierId,
        })
        setSkus((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
      }
      setDialogOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save SKU")
    } finally {
      setFormLoading(false)
    }
  }

  async function handleDeactivate() {
    if (!deactivateTarget) return
    setDeactivating(true)
    setDeactivateError(null)
    try {
      await skusApi.deactivate(deactivateTarget.id)
      setSkus((prev) =>
        prev.map((s) => (s.id === deactivateTarget.id ? { ...s, isActive: false } : s)),
      )
      setDeactivateTarget(null)
    } catch (err) {
      setDeactivateError(err instanceof Error ? err.message : "Failed to deactivate SKU")
    } finally {
      setDeactivating(false)
    }
  }

  const classLabels: Record<string, [string, string]> = {
    Raw: ["Raw", "خام"],
    Packaging: ["Packaging", "تغليف"],
    Finished: ["Finished", "منتج نهائي"],
    Consumable: ["Consumable", "مستهلك"],
  }

  function classLabel(cls: string) {
    const pair = classLabels[cls]
    return pair ? (isRtl ? pair[1] : pair[0]) : cls
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-3 sm:space-y-4">
      {/* Page header */}
      <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center size-9 rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Package className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight">{t("SKUs", "الوحدات")}</h1>
            <p className="text-xs text-muted-foreground">
              {t("Manage stock keeping units", "إدارة وحدات حفظ المخزون")}
            </p>
          </div>
        </div>
        <Button onClick={openCreate} size="sm" className="size-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 shrink-0">
          <Plus className="size-4" />
          <span className="hidden sm:inline">{t("New SKU", "وحدة جديدة")}</span>
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Search by name or code…", "بحث بالاسم أو الرمز…")}
            className="ps-8 h-9"
          />
        </div>

        {/* Classification filter */}
        <Select value={classFilter} onValueChange={setClassFilter}>
          <SelectTrigger className="h-9 w-40 shrink-0">
            <SelectValue placeholder={t("All types", "كل التصنيفات")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("All types", "كل التصنيفات")}</SelectItem>
            {classifications.map((cls) => (
              <SelectItem key={cls} value={cls}>
                {classLabel(cls)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2 text-sm text-muted-foreground shrink-0">
          <Switch
            id="inactive-toggle-sku"
            checked={includeInactive}
            onCheckedChange={setIncludeInactive}
          />
          <label htmlFor="inactive-toggle-sku" className="cursor-pointer select-none">
            {t("Show inactive", "عرض غير النشطة")}
          </label>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="size-9 shrink-0 text-muted-foreground"
          onClick={loadSkus}
        >
          <RefreshCw className="size-4" />
        </Button>
      </div>

      {/* Page-level error */}
      {error && <FieldError msg={error} />}

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="divide-y divide-border/60">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 sm:py-3.5">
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
                {filtered.map((s) => (
                  <TableRow key={s.id} className={!s.isActive ? "opacity-60" : undefined}>
                    <TableCell className="ps-2 sm:ps-2.5 lg:ps-4">
                      <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                        {s.code}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{s.nameEn}</TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground" dir="rtl">
                      {s.nameAr}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge
                        variant="outline"
                        className={CLASSIFICATION_COLORS[s.classification] ?? "border-border text-muted-foreground"}
                      >
                        {classLabel(s.classification)}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-sm tabular-nums text-muted-foreground">
                      {s.unitOfMeasure}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                      {s.supplierName || "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={
                          s.isActive
                            ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400"
                            : "border-border text-muted-foreground"
                        }
                      >
                        {s.isActive ? t("Active", "نشط") : t("Inactive", "غير نشط")}
                      </Badge>
                    </TableCell>
                    <TableCell className="pe-2 sm:pe-2.5 lg:pe-4">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-muted-foreground hover:text-foreground"
                          onClick={() => openEdit(s)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        {s.isActive && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => {
                              setDeactivateError(null)
                              setDeactivateTarget(s)
                            }}
                          >
                            <PowerOff className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {!loading && skus.length > 0 && (
        <p className="text-xs text-muted-foreground ps-1">
          {t(
            `Showing ${filtered.length} of ${skus.length} SKU${skus.length !== 1 ? "s" : ""}`,
            `عرض ${filtered.length} من ${skus.length} وحدة`,
          )}
        </p>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === "create" ? t("New SKU", "وحدة جديدة") : t("Edit SKU", "تعديل الوحدة")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 mt-1">
            {formError && <FieldError msg={formError} />}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sf-code">
                  {t("Code", "الرمز")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sf-code"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  disabled={dialogMode === "edit"}
                  placeholder="SKU-001"
                  className="font-mono"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sf-uom">
                  {t("Unit of Measure", "وحدة القياس")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sf-uom"
                  value={form.unitOfMeasure}
                  onChange={(e) => setForm((f) => ({ ...f, unitOfMeasure: e.target.value }))}
                  placeholder={t("kg, pcs, box…", "كجم، قطعة، صندوق…")}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sf-name-en">
                  {t("English Name", "الاسم الإنجليزي")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sf-name-en"
                  value={form.nameEn}
                  onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
                  placeholder="Flour"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sf-name-ar">
                  {t("Arabic Name", "الاسم العربي")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sf-name-ar"
                  value={form.nameAr}
                  onChange={(e) => setForm((f) => ({ ...f, nameAr: e.target.value }))}
                  placeholder="دقيق"
                  dir="rtl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sf-class">
                {t("Classification", "التصنيف")} <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.classification}
                onValueChange={(v) => setForm((f) => ({ ...f, classification: v }))}
                disabled={dialogMode === "edit"}
              >
                <SelectTrigger id="sf-class" className="w-full">
                  <SelectValue placeholder={t("Select classification…", "اختر التصنيف…")} />
                </SelectTrigger>
                <SelectContent>
                  {(classifications.length ? classifications : ["Raw", "Packaging", "Finished", "Consumable"]).map(
                    (cls) => (
                      <SelectItem key={cls} value={cls}>
                        {classLabel(cls)}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sf-supplier">{t("Supplier", "المورد")}</Label>
              <Select
                value={form.supplierId ?? "none"}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, supplierId: v === "none" ? null : v }))
                }
              >
                <SelectTrigger id="sf-supplier" className="w-full">
                  <SelectValue placeholder={t("No supplier", "بدون مورد")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("No supplier", "بدون مورد")}</SelectItem>
                  {suppliers.map((sup) => (
                    <SelectItem key={sup.id} value={sup.id}>
                      {sup.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t("Cancel", "إلغاء")}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={formLoading}>
                {formLoading && <Spinner className="me-1.5 size-3.5" />}
                {t("Save", "حفظ")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deactivate confirmation dialog */}
      <Dialog
        open={!!deactivateTarget}
        onOpenChange={(open) => {
          if (!open && !deactivating) setDeactivateTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("Deactivate SKU?", "تعطيل الوحدة؟")}</DialogTitle>
            <DialogDescription>
              {t(
                `"${deactivateTarget?.nameEn}" will be marked as inactive. You can restore it later by enabling "Show inactive".`,
                `سيتم تعطيل "${deactivateTarget?.nameAr}". يمكنك استعادتها لاحقًا عبر تفعيل "عرض غير النشطة".`,
              )}
            </DialogDescription>
          </DialogHeader>
          {deactivateError && (
            <div className="-mt-2">
              <FieldError msg={deactivateError} />
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={deactivating}>
                {t("Cancel", "إلغاء")}
              </Button>
            </DialogClose>
            <Button variant="destructive" onClick={handleDeactivate} disabled={deactivating}>
              {deactivating && <Spinner className="me-1.5 size-3.5" />}
              {t("Deactivate", "تعطيل")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
