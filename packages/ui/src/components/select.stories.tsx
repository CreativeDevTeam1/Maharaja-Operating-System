import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
  SelectLabel,
  SelectSeparator,
} from "./select"

const meta: Meta<typeof Select> = {
  title: "UI/Select",
  component: Select,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Select>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Select>
        <SelectTrigger className="w-48" aria-label={t("Branch", "الفرع")}>
          <SelectValue placeholder={t("Select branch", "اختر الفرع")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="branch-a">{t("Branch A – Downtown", "الفرع أ – وسط المدينة")}</SelectItem>
          <SelectItem value="branch-b">{t("Branch B – Maadi", "الفرع ب – المعادي")}</SelectItem>
          <SelectItem value="branch-c">{t("Branch C – New Cairo", "الفرع ج – القاهرة الجديدة")}</SelectItem>
        </SelectContent>
      </Select>
    )
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)

    await step("opens on trigger click", async () => {
      const trigger = canvas.getByRole("combobox")
      await userEvent.click(trigger)
      const listbox = await screen.findByRole("listbox")
      await expect(listbox).toBeInTheDocument()
    })

    await step("at least 3 options are listed", async () => {
      const options = screen.getAllByRole("option")
      await expect(options.length).toBe(3)
    })
  },
}

export const WithGroups: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Select>
        <SelectTrigger className="w-52" aria-label={t("Category", "الفئة")}>
          <SelectValue placeholder={t("Select category", "اختر الفئة")} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>{t("Proteins", "البروتينات")}</SelectLabel>
            <SelectItem value="chicken">{t("Chicken Breast", "صدر الدجاج")}</SelectItem>
            <SelectItem value="beef">{t("Ground Beef", "اللحم المفروم")}</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>{t("Vegetables", "الخضروات")}</SelectLabel>
            <SelectItem value="tomato">{t("Tomato", "طماطم")}</SelectItem>
            <SelectItem value="onion">{t("Onion", "بصل")}</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    )
  },
}

export const Small: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Select>
        <SelectTrigger size="sm" className="w-40" aria-label={t("Priority", "الأولوية")}>
          <SelectValue placeholder={t("Priority", "الأولوية")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="high">{t("High", "عالية")}</SelectItem>
          <SelectItem value="medium">{t("Medium", "متوسطة")}</SelectItem>
          <SelectItem value="low">{t("Low", "منخفضة")}</SelectItem>
        </SelectContent>
      </Select>
    )
  },
}

export const Disabled: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <Select disabled>
        <SelectTrigger className="w-48" aria-label={isRtl ? "معطّل" : "Disabled"}>
          <SelectValue placeholder={isRtl ? "معطّل" : "Disabled"} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">Option A</SelectItem>
        </SelectContent>
      </Select>
    )
  },
}

export const Invalid: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <Select>
        <SelectTrigger className="w-48" aria-invalid aria-label={isRtl ? "حقل مطلوب" : "Required field"}>
          <SelectValue placeholder={isRtl ? "مطلوب" : "Required"} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">Option A</SelectItem>
        </SelectContent>
      </Select>
    )
  },
}
