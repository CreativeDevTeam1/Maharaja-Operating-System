import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { Table, TableActionButton, TableActionCell, TableActionHead, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption, TableStateRow } from "./table"
import { Badge } from "./badge"
import { Button } from "./button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./card"
import { Checkbox } from "./checkbox"
import { DataTablePagination } from "./data-table-pagination"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select"
import { CheckIcon, EyeIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { TooltipProvider } from "./tooltip"
import {
  DetailsDialogGrid,
  DetailsDialogItem,
  ViewDetailsDialog,
} from "./details-dialog"

const meta: Meta<typeof Table> = {
  title: "UI/Table",
  component: Table,
  tags: ["autodocs"],
  decorators: [(Story) => <TooltipProvider><Story /></TooltipProvider>],
}

export default meta
type Story = StoryObj<typeof Table>

type StatusVariant = "warning" | "info" | "success" | "destructive" | "outline"

const statusConfig: Record<string, { en: string; ar: string; variant: StatusVariant }> = {
  pending:      { en: "Pending",      ar: "معلق",        variant: "warning"     },
  processing:   { en: "Processing",   ar: "قيد التنفيذ", variant: "info"        },
  dispatched:   { en: "Dispatched",   ar: "مُصرَّف",    variant: "success"     },
  critical:     { en: "Critical",     ar: "حرج",         variant: "destructive" },
  cancelled:    { en: "Cancelled",    ar: "ملغى",        variant: "outline"     },
}

const stableRows = Array.from({ length: 23 }, (_, index) => ({
  id: index + 1,
  reference: `PO-${String(index + 1).padStart(4, "0")}`,
  supplier: `Supplier ${String.fromCharCode(65 + (index % 8))}`,
  quantity: `${(index + 1) * 125} kg`,
  status: index % 3 === 0 ? "Pending" : index % 3 === 1 ? "Approved" : "Review",
}))

type DemoState = "ready" | "loading" | "empty" | "error"

function FixedTableCardDemo() {
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [query, setQuery] = React.useState("")
  const [ascending, setAscending] = React.useState(true)
  const [state, setState] = React.useState<DemoState>("ready")
  const [selected, setSelected] = React.useState<Set<number>>(() => new Set())

  const filteredRows = React.useMemo(() => {
    if (state === "empty") return []
    const normalizedQuery = query.trim().toLowerCase()
    const matchingRows = normalizedQuery
      ? stableRows.filter((row) => `${row.reference} ${row.supplier} ${row.status}`.toLowerCase().includes(normalizedQuery))
      : stableRows
    return [...matchingRows].sort((left, right) =>
      ascending ? left.reference.localeCompare(right.reference) : right.reference.localeCompare(left.reference),
    )
  }, [ascending, query, state])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const visibleRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize)
  const stateMessage =
    state === "loading" ? "Loading purchase orders…"
    : state === "error" ? "Purchase orders could not be loaded."
    : "No purchase orders match the current filters."

  function changePageSize(nextPageSize: number) {
    setPageSize(nextPageSize)
    setPage(1)
  }

  function toggleRow(id: number, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  return (
    <Card data-testid="fixed-table-card" className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle>Purchase orders</CardTitle>
        <CardDescription>Stable table-card reference implementation</CardDescription>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input
            aria-label="Search purchase orders"
            placeholder="Search purchase orders"
            value={query}
            className="max-w-xs"
            onChange={(event) => {
              setQuery(event.currentTarget.value)
              setPage(1)
            }}
          />
          <Select
            value={state}
            onValueChange={(value) => {
              setState(value as DemoState)
              setPage(1)
            }}
          >
            <SelectTrigger aria-label="Table state" width="content">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ready">Ready</SelectItem>
              <SelectItem value="loading">Loading</SelectItem>
              <SelectItem value="empty">Empty</SelectItem>
              <SelectItem value="error">Error</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table id="purchase-orders-table" aria-busy={state === "loading"} scrollLabel="Purchase orders data table">
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <span className="sr-only">Select</span>
              </TableHead>
              <TableHead aria-sort={ascending ? "ascending" : "descending"}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Sort by reference"
                  onClick={() => setAscending((current) => !current)}
                >
                  Reference {ascending ? "↑" : "↓"}
                </Button>
              </TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state !== "ready" || visibleRows.length === 0 ? (
              <TableStateRow
                colSpan={5}
                state={state === "ready" ? "empty" : state}
              >
                {stateMessage}
              </TableStateRow>
            ) : (
              visibleRows.map((row) => (
                <TableRow key={row.id} data-state={selected.has(row.id) ? "selected" : undefined}>
                  <TableCell>
                    <Checkbox
                      aria-label={`Select ${row.reference}`}
                      checked={selected.has(row.id)}
                      onCheckedChange={(checked) => toggleRow(row.id, checked === true)}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-xs">{row.reference}</TableCell>
                  <TableCell>{row.supplier}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">{row.quantity}</TableCell>
                  <TableCell>{row.status}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <DataTablePagination
          controls="purchase-orders-table"
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredRows.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={changePageSize}
          disabled={state === "loading" || state === "error"}
        />
      </CardContent>
    </Card>
  )
}

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en

    const rows = [
      { sku: "CHK-001", desc: t("Chicken Breast",   "صدر الدجاج"),      qty: "24 kg",          status: "pending"    },
      { sku: "TMT-003", desc: t("Tomato Paste",     "معجون الطماطم"),   qty: `6 ${t("cans", "علب")}`, status: "processing" },
      { sku: "OLV-011", desc: t("Olive Oil",        "زيت الزيتون"),     qty: "2 L",            status: "dispatched" },
      { sku: "CRM-007", desc: t("Heavy Cream",      "كريمة الطهي"),     qty: "12 L",           status: "critical"   },
      { sku: "RCE-004", desc: t("Basmati Rice",     "أرز بسمتي"),       qty: "50 kg",          status: "cancelled"  },
    ]

    return (
      <Table>
        <TableCaption>{t("Kitchen dispatch queue – last 7 days", "قائمة صرف المطبخ – آخر ٧ أيام")}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>{t("SKU", "رمز المنتج")}</TableHead>
            <TableHead>{t("Description", "الوصف")}</TableHead>
            <TableHead>{t("Qty Requested", "الكمية المطلوبة")}</TableHead>
            <TableHead>{t("Status", "الحالة")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const s = statusConfig[row.status]
            return (
              <TableRow key={row.sku}>
                <TableCell className="font-mono">{row.sku}</TableCell>
                <TableCell>{row.desc}</TableCell>
                <TableCell>{row.qty}</TableCell>
                <TableCell>
                  <Badge variant={s.variant}>{isRtl ? s.ar : s.en}</Badge>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3}>{t("Total", "الإجمالي")}</TableCell>
            <TableCell>{t("5 items", "٥ عناصر")}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    )
  },
}

export const FixedCard: Story = {
  render: () => <FixedTableCardDemo />,
  parameters: {
    layout: "padded",
  },
}

export const FixedActionColumn: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    const rows = [
      { id: "REQ-001", status: t("Pending", "معلّق"), canApprove: true },
      { id: "REQ-002", status: t("Approved", "معتمد"), canApprove: false },
    ]

    return (
      <Table className="min-w-[42rem]">
        <TableHeader>
          <TableRow>
            <TableHead>{t("Request", "الطلب")}</TableHead>
            <TableHead>{t("Status", "الحالة")}</TableHead>
            <TableActionHead actionCount={4}>{t("Actions", "الإجراءات")}</TableActionHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="font-mono">{row.id}</TableCell>
              <TableCell>{row.status}</TableCell>
              <TableActionCell
                actionCount={4}
                label={t(`Actions for ${row.id}`, `إجراءات ${row.id}`)}
                actions={[
                  {
                    id: "view",
                    label: t("View", "عرض"),
                    icon: <EyeIcon />,
                    render: (button) => (
                      <ViewDetailsDialog
                        trigger={button}
                        title={t("Request details", "تفاصيل الطلب")}
                        description={row.id}
                        closeLabel={t("Close details", "إغلاق التفاصيل")}
                        dir={isRtl ? "rtl" : "ltr"}
                      >
                        <DetailsDialogGrid>
                          <DetailsDialogItem label={t("Request", "الطلب")} value={row.id} />
                          <DetailsDialogItem label={t("Status", "الحالة")} value={row.status} />
                        </DetailsDialogGrid>
                      </ViewDetailsDialog>
                    ),
                  },
                  { id: "edit", label: t("Edit", "تعديل"), icon: <PencilIcon /> },
                  {
                    id: "approve",
                    label: t("Approve", "اعتماد"),
                    icon: <CheckIcon />,
                    disabled: !row.canApprove,
                  },
                  {
                    id: "delete",
                    label: t("Delete", "حذف"),
                    icon: <Trash2Icon />,
                    variant: "destructive",
                    disabled: true,
                  },
                ]}
              />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  },
}

export const StickyIdentityColumn: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    const rows = [
      { user: t("Mona Hassan", "منى حسن"), email: "mona@example.com", role: t("Inventory Manager", "مدير المخزون"), status: t("Active", "نشط") },
      { user: t("Omar Ali", "عمر علي"), email: "omar@example.com", role: t("Kitchen Manager", "مدير المطبخ"), status: t("Active", "نشط") },
      { user: t("Nour Adel", "نور عادل"), email: "nour@example.com", role: t("Factory Operator", "مشغل المصنع"), status: t("Inactive", "غير نشط") },
    ]

    return (
      <Table className="min-w-[64rem]" containerClassName="h-80" scrollLabel={t("User directory", "دليل المستخدمين")}>
        <TableHeader>
          <TableRow>
            <TableHead sticky="start" className="w-72 min-w-72 ps-4">{t("User", "المستخدم")}</TableHead>
            <TableHead className="min-w-52">{t("Role", "الدور")}</TableHead>
            <TableHead className="min-w-40">{t("Status", "الحالة")}</TableHead>
            <TableHead className="min-w-56">{t("Permissions", "الصلاحيات")}</TableHead>
            <TableHead className="min-w-56">{t("Last updated", "آخر تحديث")}</TableHead>
            <TableActionHead actionCount={1}>{t("Actions", "الإجراءات")}</TableActionHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.email}>
              <TableCell sticky="start" className="w-72 min-w-72 ps-4">
                <div className="font-medium">{row.user}</div>
                <div className="text-xs text-muted-foreground">{row.email}</div>
              </TableCell>
              <TableCell>{row.role}</TableCell>
              <TableCell>{row.status}</TableCell>
              <TableCell>{t("3 direct permissions", "٣ صلاحيات مباشرة")}</TableCell>
              <TableCell>{t("Today", "اليوم")}</TableCell>
              <TableActionCell
                actionCount={1}
                label={t(`Actions for ${row.user}`, `إجراءات ${row.user}`)}
                actions={[
                  {
                    id: "view",
                    label: t("View user", "عرض المستخدم"),
                    icon: <EyeIcon />,
                    render: (button) => (
                      <ViewDetailsDialog
                        trigger={button}
                        title={t("User details", "تفاصيل المستخدم")}
                        description={row.email}
                        closeLabel={t("Close details", "إغلاق التفاصيل")}
                        dir={isRtl ? "rtl" : "ltr"}
                      >
                        <DetailsDialogGrid>
                          <DetailsDialogItem label={t("User", "المستخدم")} value={row.user} />
                          <DetailsDialogItem label={t("Role", "الدور")} value={row.role} />
                          <DetailsDialogItem label={t("Status", "الحالة")} value={row.status} />
                          <DetailsDialogItem label={t("Permissions", "الصلاحيات")} value={t("3 direct permissions", "٣ صلاحيات مباشرة")} />
                        </DetailsDialogGrid>
                      </ViewDetailsDialog>
                    ),
                  },
                ]}
              />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  },
  parameters: { layout: "padded" },
}

/**
 * The composition every Factory table currently uses: raw `TableActionButton`
 * children rather than the `actions` array. Collapsed, they must still become
 * a labelled vertical menu.
 */
export const RowActionsFromChildren: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    const rows = [
      { id: "SKU-0001", name: t("Flour Type 55", "دقيق نوع 55") },
      { id: "SKU-0002", name: t("Caster Sugar", "سكر ناعم") },
    ]

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-40 ps-4">{t("Code", "الرمز")}</TableHead>
            <TableHead className="min-w-56">{t("Name", "الاسم")}</TableHead>
            <TableActionHead actionCount={3}>{t("Actions", "الإجراءات")}</TableActionHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="ps-4 font-mono text-xs">{row.id}</TableCell>
              <TableCell>{row.name}</TableCell>
              <TableActionCell actionCount={3} label={t(`Actions for ${row.id}`, `إجراءات ${row.id}`)}>
                <TableActionButton variant="default" label={t("Edit", "تعديل")}>
                  <PencilIcon />
                </TableActionButton>
                <TableActionButton variant="secondary" label={t("View details", "عرض التفاصيل")}>
                  <EyeIcon />
                </TableActionButton>
                <TableActionButton variant="destructive" label={t("Delete", "حذف")}>
                  <Trash2Icon />
                </TableActionButton>
              </TableActionCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  },
  parameters: { layout: "padded" },
}
