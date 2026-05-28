import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import {
  Menubar, MenubarMenu, MenubarTrigger, MenubarContent,
  MenubarItem, MenubarLabel, MenubarSeparator, MenubarShortcut,
  MenubarCheckboxItem, MenubarRadioGroup, MenubarRadioItem,
  MenubarSub, MenubarSubTrigger, MenubarSubContent,
} from "./menubar"

const meta: Meta<typeof Menubar> = {
  title: "UI/Menubar",
  component: Menubar,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Menubar>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>{t("File", "ملف")}</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>
              {t("New Receipt", "إيصال جديد")}
              <MenubarShortcut>⌘N</MenubarShortcut>
            </MenubarItem>
            <MenubarItem>
              {t("Save Draft", "حفظ مسودة")}
              <MenubarShortcut>⌘S</MenubarShortcut>
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem>
              {t("Print", "طباعة")}
              <MenubarShortcut>⌘P</MenubarShortcut>
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>{t("Edit", "تعديل")}</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>
              {t("Undo", "تراجع")}
              <MenubarShortcut>⌘Z</MenubarShortcut>
            </MenubarItem>
            <MenubarItem>
              {t("Redo", "إعادة")}
              <MenubarShortcut>⌘⇧Z</MenubarShortcut>
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem>{t("Select All", "تحديد الكل")}</MenubarItem>
            <MenubarSeparator />
            <MenubarItem variant="destructive">{t("Clear All", "مسح الكل")}</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>{t("View", "عرض")}</MenubarTrigger>
          <MenubarContent>
            <MenubarLabel>{t("Columns", "الأعمدة")}</MenubarLabel>
            <MenubarSeparator />
            <MenubarCheckboxItem checked>{t("SKU", "رمز المنتج")}</MenubarCheckboxItem>
            <MenubarCheckboxItem checked>{t("Description", "الوصف")}</MenubarCheckboxItem>
            <MenubarCheckboxItem>{t("Batch", "الدفعة")}</MenubarCheckboxItem>
            <MenubarCheckboxItem checked>{t("Quantity", "الكمية")}</MenubarCheckboxItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const triggers = canvas.getAllByRole("menuitem")
    await userEvent.click(triggers[0])
    const menu = await screen.findByRole("menu")
    await expect(menu).toHaveAttribute("data-state", "open")
  },
}

export const WithSubMenus: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>{t("Actions", "إجراءات")}</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>{t("View Details", "عرض التفاصيل")}</MenubarItem>
            <MenubarSub>
              <MenubarSubTrigger>{t("Export As", "تصدير بصيغة")}</MenubarSubTrigger>
              <MenubarSubContent>
                <MenubarItem>{t("PDF", "PDF")}</MenubarItem>
                <MenubarItem>{t("CSV", "CSV")}</MenubarItem>
                <MenubarItem>{t("Excel", "إكسل")}</MenubarItem>
              </MenubarSubContent>
            </MenubarSub>
            <MenubarSeparator />
            <MenubarItem variant="destructive">{t("Delete", "حذف")}</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>{t("Sort", "ترتيب")}</MenubarTrigger>
          <MenubarContent>
            <MenubarLabel>{t("Sort By", "ترتيب حسب")}</MenubarLabel>
            <MenubarSeparator />
            <MenubarRadioGroup value="date">
              <MenubarRadioItem value="date">{t("Date", "التاريخ")}</MenubarRadioItem>
              <MenubarRadioItem value="name">{t("Name", "الاسم")}</MenubarRadioItem>
              <MenubarRadioItem value="qty">{t("Quantity", "الكمية")}</MenubarRadioItem>
            </MenubarRadioGroup>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
    )
  },
}
