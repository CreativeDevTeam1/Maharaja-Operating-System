import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import {
  ContextMenu, ContextMenuTrigger, ContextMenuContent,
  ContextMenuItem, ContextMenuLabel, ContextMenuSeparator,
  ContextMenuCheckboxItem, ContextMenuRadioGroup, ContextMenuRadioItem,
  ContextMenuShortcut, ContextMenuSub, ContextMenuSubTrigger, ContextMenuSubContent,
} from "./context-menu"

const meta: Meta<typeof ContextMenu> = {
  title: "UI/ContextMenu",
  component: ContextMenu,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof ContextMenu>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ContextMenu>
        <ContextMenuTrigger className="flex h-24 w-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground select-none">
          {t("Right-click here", "انقر بزر الماوس الأيمن هنا")}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuLabel>{t("Inventory Item", "عنصر المخزون")}</ContextMenuLabel>
          <ContextMenuSeparator />
          <ContextMenuItem>
            {t("View Details", "عرض التفاصيل")}
            <ContextMenuShortcut>⌘D</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem>
            {t("Edit Record", "تعديل السجل")}
            <ContextMenuShortcut>⌘E</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem>
            {t("Duplicate", "تكرار")}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive">
            {t("Delete", "حذف")}
            <ContextMenuShortcut>⌫</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Match either English ("Right-click here") or Arabic ("انقر بزر")
    const trigger = canvas.getByText(/right-click|انقر بزر/i)
    await userEvent.pointer({ keys: "[MouseRight]", target: trigger })
    const menu = await screen.findByRole("menu")
    await expect(menu).toHaveAttribute("data-state", "open")
  },
}

export const WithSubMenu: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ContextMenu>
        <ContextMenuTrigger className="flex h-24 w-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground select-none">
          {t("Right-click here", "انقر بزر الماوس الأيمن هنا")}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>{t("View Details", "عرض التفاصيل")}</ContextMenuItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger>{t("Export As", "تصدير بصيغة")}</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>{t("PDF", "PDF")}</ContextMenuItem>
              <ContextMenuItem>{t("CSV", "CSV")}</ContextMenuItem>
              <ContextMenuItem>{t("Excel", "إكسل")}</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive">{t("Delete", "حذف")}</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    )
  },
}

export const WithCheckboxes: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ContextMenu>
        <ContextMenuTrigger className="flex h-24 w-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground select-none">
          {t("Right-click here", "انقر بزر الماوس الأيمن هنا")}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuLabel>{t("View Options", "خيارات العرض")}</ContextMenuLabel>
          <ContextMenuSeparator />
          <ContextMenuCheckboxItem checked>{t("Show SKU", "عرض الرمز")}</ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem checked>{t("Show Quantity", "عرض الكمية")}</ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem>{t("Show Batch", "عرض الدفعة")}</ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem>{t("Show WAC", "عرض متوسط التكلفة")}</ContextMenuCheckboxItem>
        </ContextMenuContent>
      </ContextMenu>
    )
  },
}

export const WithRadioGroup: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ContextMenu>
        <ContextMenuTrigger className="flex h-24 w-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground select-none">
          {t("Right-click here", "انقر بزر الماوس الأيمن هنا")}
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuLabel>{t("Sort By", "ترتيب حسب")}</ContextMenuLabel>
          <ContextMenuSeparator />
          <ContextMenuRadioGroup value="name">
            <ContextMenuRadioItem value="name">{t("Name", "الاسم")}</ContextMenuRadioItem>
            <ContextMenuRadioItem value="sku">{t("SKU Code", "رمز المنتج")}</ContextMenuRadioItem>
            <ContextMenuRadioItem value="qty">{t("Quantity", "الكمية")}</ContextMenuRadioItem>
            <ContextMenuRadioItem value="date">{t("Date", "التاريخ")}</ContextMenuRadioItem>
          </ContextMenuRadioGroup>
        </ContextMenuContent>
      </ContextMenu>
    )
  },
}
