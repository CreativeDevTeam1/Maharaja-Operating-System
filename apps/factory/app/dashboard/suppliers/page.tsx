"use client"

import * as React from "react"
import {
  Building2,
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
  Textarea,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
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
import { suppliersApi, type Supplier, type SupplierCreate } from "../../../lib/api"

const EMPTY_FORM: SupplierCreate = {
  code: "",
  name: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
}

function FieldError({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
      <AlertCircle className="size-4 shrink-0" />
      {msg}
    </div>
  )
}

export default function SuppliersPage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  // List state
  const [suppliers, setSuppliers] = React.useState<Supplier[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [includeInactive, setIncludeInactive] = React.useState(false)
  const [search, setSearch] = React.useState("")

  // Create / edit dialog
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [dialogMode, setDialogMode] = React.useState<"create" | "edit">("create")
  const [editTarget, setEditTarget] = React.useState<Supplier | null>(null)
  const [form, setForm] = React.useState<SupplierCreate>(EMPTY_FORM)
  const [formLoading, setFormLoading] = React.useState(false)
  const [formError, setFormError] = React.useState<string | null>(null)

  // Deactivate dialog
  const [deactivateTarget, setDeactivateTarget] = React.useState<Supplier | null>(null)
  const [deactivating, setDeactivating] = React.useState(false)
  const [deactivateError, setDeactivateError] = React.useState<string | null>(null)

  const load = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await suppliersApi.list({ includeInactive })
      setSuppliers(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load suppliers")
    } finally {
      setLoading(false)
    }
  }, [includeInactive])

  React.useEffect(() => { load() }, [load])

  const filtered = React.useMemo(() => {
    const q = search.toLowerCase()
    if (!q) return suppliers
    return suppliers.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q),
    )
  }, [suppliers, search])

  function openCreate() {
    setDialogMode("create")
    setEditTarget(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setDialogOpen(true)
  }

  function openEdit(s: Supplier) {
    setDialogMode("edit")
    setEditTarget(s)
    setForm({
      code: s.code,
      name: s.name,
      contactPerson: s.contactPerson,
      phone: s.phone,
      email: s.email,
      address: s.address,
    })
    setFormError(null)
    setDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.code.trim() || !form.name.trim()) {
      setFormError(t("Code and Name are required.", "الرمز والاسم مطلوبان."))
      return
    }
    setFormLoading(true)
    setFormError(null)
    try {
      if (dialogMode === "create") {
        const created = await suppliersApi.create(form)
        setSuppliers((prev) => [created, ...prev])
      } else if (editTarget) {
        const { code: _, ...update } = form
        const updated = await suppliersApi.update(editTarget.id, update)
        setSuppliers((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
      }
      setDialogOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save supplier")
    } finally {
      setFormLoading(false)
    }
  }

  async function handleDeactivate() {
    if (!deactivateTarget) return
    setDeactivating(true)
    setDeactivateError(null)
    try {
      await suppliersApi.deactivate(deactivateTarget.id)
      setSuppliers((prev) =>
        prev.map((s) => (s.id === deactivateTarget.id ? { ...s, isActive: false } : s)),
      )
      setDeactivateTarget(null)
    } catch (err) {
      setDeactivateError(err instanceof Error ? err.message : "Failed to deactivate supplier")
    } finally {
      setDeactivating(false)
    }
  }

  function setField(key: keyof SupplierCreate, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-3 sm:space-y-4">
      {/* Page header */}
      <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center size-9 rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20">
            <Building2 className="size-5 text-blue-700 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight">{t("Suppliers", "الموردون")}</h1>
            <p className="text-xs text-muted-foreground">
              {t("Manage supplier records", "إدارة بيانات الموردين")}
            </p>
          </div>
        </div>
        <Button onClick={openCreate} size="sm" className="size-8 sm:w-auto sm:px-3 gap-0 sm:gap-1.5 shrink-0">
          <Plus className="size-4" />
          <span className="hidden sm:inline">{t("New Supplier", "مورد جديد")}</span>
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Search by name, code or email…", "بحث بالاسم أو الرمز…")}
            className="ps-8 h-9"
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground shrink-0">
          <Switch
            id="inactive-toggle"
            checked={includeInactive}
            onCheckedChange={setIncludeInactive}
          />
          <label htmlFor="inactive-toggle" className="cursor-pointer select-none">
            {t("Show inactive", "عرض غير النشطين")}
          </label>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-9 shrink-0 text-muted-foreground"
          onClick={load}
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
                  {search
                    ? t("Try a different search term.", "جرّب بحثًا مختلفًا.")
                    : t("Add your first supplier to get started.", "أضف أول مورد للبدء.")}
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
                {filtered.map((s) => (
                  <TableRow key={s.id} className={!s.isActive ? "opacity-60" : undefined}>
                    <TableCell className="ps-2 sm:ps-2.5 lg:ps-4">
                      <span className="font-mono text-xs tabular-nums bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                        {s.code}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                      {s.contactPerson || "—"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-sm tabular-nums text-muted-foreground" dir="ltr">
                      {s.phone || "—"}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                      {s.email || "—"}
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

      {!loading && suppliers.length > 0 && (
        <p className="text-xs text-muted-foreground ps-1">
          {t(
            `Showing ${filtered.length} of ${suppliers.length} supplier${suppliers.length !== 1 ? "s" : ""}`,
            `عرض ${filtered.length} من ${suppliers.length} مورد`,
          )}
        </p>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === "create" ? t("New Supplier", "مورد جديد") : t("Edit Supplier", "تعديل المورد")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 mt-1">
            {formError && <FieldError msg={formError} />}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="f-code">
                  {t("Code", "الرمز")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="f-code"
                  value={form.code}
                  onChange={(e) => setField("code", e.target.value)}
                  disabled={dialogMode === "edit"}
                  placeholder="SUP-001"
                  className="font-mono"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-name">
                  {t("Name", "الاسم")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="f-name"
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  placeholder={t("Supplier name", "اسم المورد")}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="f-contact">{t("Contact Person", "جهة الاتصال")}</Label>
                <Input
                  id="f-contact"
                  value={form.contactPerson}
                  onChange={(e) => setField("contactPerson", e.target.value)}
                  placeholder={t("Full name", "الاسم الكامل")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="f-phone">{t("Phone", "الهاتف")}</Label>
                <Input
                  id="f-phone"
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  placeholder="01000000000"
                  className="font-mono"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="f-email">{t("Email", "البريد الإلكتروني")}</Label>
              <Input
                id="f-email"
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                placeholder="supplier@example.com"
                dir="ltr"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="f-address">{t("Address", "العنوان")}</Label>
              <Textarea
                id="f-address"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                placeholder={t("Street, city, country", "الشارع، المدينة، الدولة")}
                rows={3}
                className="resize-none"
              />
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
            <DialogTitle>{t("Deactivate Supplier?", "تعطيل المورد؟")}</DialogTitle>
            <DialogDescription>
              {t(
                `"${deactivateTarget?.name}" will be marked as inactive. You can restore it later by enabling "Show inactive".`,
                `سيتم تعطيل "${deactivateTarget?.name}". يمكنك استعادته لاحقًا عبر تفعيل "عرض غير النشطين".`,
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
