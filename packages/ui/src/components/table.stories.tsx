import type { Meta, StoryObj } from "@storybook/react"
import { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption } from "./table"
import { Badge } from "./badge"

const meta: Meta<typeof Table> = {
  title: "UI/Table",
  component: Table,
  tags: ["autodocs"],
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

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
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
