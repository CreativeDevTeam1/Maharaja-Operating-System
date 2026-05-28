import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuCheckboxItem, DropdownMenuShortcut,
} from "./dropdown-menu"
import { Button } from "./button"
import { MoreHorizontalIcon } from "lucide-react"

const meta: Meta<typeof DropdownMenu> = {
  title: "UI/DropdownMenu",
  component: DropdownMenu,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof DropdownMenu>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">{t("Actions", "إجراءات")}</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>{t("Dispatch", "الصرف")}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>{t("View Details", "عرض التفاصيل")}</DropdownMenuItem>
          <DropdownMenuItem>{t("Edit Request", "تعديل الطلب")}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">{t("Cancel Request", "إلغاء الطلب")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)

    await step("opens on trigger click", async () => {
      const trigger = canvas.getByRole("button")
      await userEvent.click(trigger)
      const menu = await screen.findByRole("menu")
      await expect(menu).toHaveAttribute("data-state", "open")
    })

    await step("menu items are reachable", async () => {
      const items = screen.getAllByRole("menuitem")
      await expect(items.length).toBeGreaterThanOrEqual(2)
    })
  },
}

export const WithShortcuts: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t("More actions", "المزيد من الإجراءات")}>
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            {t("Export CSV", "تصدير CSV")}
            <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem>
            {t("Print", "طباعة")}
            <DropdownMenuShortcut>⌘P</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  },
}

export const WithCheckboxes: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">{t("Columns", "الأعمدة")}</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>{t("Toggle columns", "تبديل الأعمدة")}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked>{t("SKU Code", "رمز المنتج")}</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem checked>{t("Description", "الوصف")}</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem>{t("Batch", "الدفعة")}</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem checked>{t("Quantity", "الكمية")}</DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  },
}
