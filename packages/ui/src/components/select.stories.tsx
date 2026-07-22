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
  tags: ["autodocs", "dropdown-width"],
  decorators: [
    (Story) => (
      <div className="w-full max-w-sm">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "Select triggers fill their parent by default. Set `width=\"content\"` only for intentional compact toolbar, inline, or utility controls.",
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof Select>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Select>
        <SelectTrigger aria-label={t("Branch", "الفرع")}>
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
    const trigger = canvas.getByRole("combobox")
    const field = trigger.parentElement

    await step("opens on trigger click", async () => {
      await expect(trigger).toHaveAttribute("data-width", "full")
      await expect(field).not.toBeNull()
      await expect(Math.abs(trigger.getBoundingClientRect().width - field!.getBoundingClientRect().width)).toBeLessThanOrEqual(1)
      await userEvent.click(trigger)
      const listbox = await screen.findByRole("listbox")
      await expect(listbox).toBeInTheDocument()
    })

    await step("at least 3 options are listed", async () => {
      const options = screen.getAllByRole("option")
      await expect(options.length).toBe(3)
    })

    await step("supports keyboard selection and restores focus", async () => {
      await userEvent.keyboard("{ArrowDown}{Enter}")
      await expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
      await expect(trigger).toHaveFocus()

      await userEvent.keyboard("{Enter}")
      await expect(await screen.findByRole("listbox")).toBeInTheDocument()
      await userEvent.keyboard("{Escape}")
      await expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
      await expect(trigger).toHaveFocus()
    })
  },
}

export const WithGroups: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Select>
        <SelectTrigger aria-label={t("Category", "الفئة")}>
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
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Select>
        <SelectTrigger size="sm" aria-label={t("Priority", "الأولوية")}>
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
    const isRtl = context.globals.direction === "rtl"
    return (
      <Select disabled>
        <SelectTrigger aria-label={isRtl ? "معطّل" : "Disabled"}>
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
    const isRtl = context.globals.direction === "rtl"
    return (
      <Select>
        <SelectTrigger aria-invalid aria-label={isRtl ? "حقل مطلوب" : "Required field"}>
          <SelectValue placeholder={isRtl ? "مطلوب" : "Required"} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">Option A</SelectItem>
        </SelectContent>
      </Select>
    )
  },
}

export const ContentWidth: Story = {
  render: () => (
    <Select defaultValue="compact">
      <SelectTrigger width="content" aria-label="Compact utility filter">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="compact">Compact</SelectItem>
        <SelectItem value="another">Another option</SelectItem>
      </SelectContent>
    </Select>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("combobox")).toHaveAttribute("data-width", "content")
  },
}
