import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { NativeSelect, NativeSelectOption, NativeSelectOptGroup } from "./native-select"

const meta: Meta<typeof NativeSelect> = {
  title: "UI/NativeSelect",
  component: NativeSelect,
  tags: ["autodocs", "dropdown-width"],
  decorators: [(Story) => <div className="w-full max-w-sm"><Story /></div>],
}

export default meta
type Story = StoryObj<typeof NativeSelect>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <NativeSelect defaultValue="" aria-label={t("Unit of measure", "وحدة القياس")}>
        <NativeSelectOption value="" disabled>{t("Select unit…", "اختر الوحدة…")}</NativeSelectOption>
        <NativeSelectOption value="kg">{t("Kilogram (kg)", "كيلوجرام (كجم)")}</NativeSelectOption>
        <NativeSelectOption value="pcs">{t("Pieces (pcs)", "قطع")}</NativeSelectOption>
        <NativeSelectOption value="ltr">{t("Litre (ltr)", "لتر")}</NativeSelectOption>
      </NativeSelect>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const select = canvas.getByRole("combobox", { name: "Unit of measure" })
    await userEvent.selectOptions(select, "kg")
    await expect(select).toHaveValue("kg")
  },
}

export const SmallCompact: Story = {
  render: () => (
    <NativeSelect size="sm" width="content" defaultValue="kg" aria-label="Unit of measure">
      <NativeSelectOption value="kg">kg</NativeSelectOption>
      <NativeSelectOption value="pcs">pcs</NativeSelectOption>
      <NativeSelectOption value="ltr">ltr</NativeSelectOption>
    </NativeSelect>
  ),
}

export const WithGroups: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <NativeSelect defaultValue="" aria-label={t("SKU category", "فئة الصنف")}>
        <NativeSelectOption value="" disabled>{t("Select category…", "اختر الفئة…")}</NativeSelectOption>
        <NativeSelectOptGroup label={t("Meat", "لحوم")}>
          <NativeSelectOption value="chicken">{t("Chicken", "دجاج")}</NativeSelectOption>
          <NativeSelectOption value="beef">{t("Beef", "لحم بقري")}</NativeSelectOption>
        </NativeSelectOptGroup>
        <NativeSelectOptGroup label={t("Produce", "خضروات وفاكهة")}>
          <NativeSelectOption value="tomato">{t("Tomato", "طماطم")}</NativeSelectOption>
          <NativeSelectOption value="onion">{t("Onion", "بصل")}</NativeSelectOption>
        </NativeSelectOptGroup>
      </NativeSelect>
    )
  },
}

export const Disabled: Story = {
  render: () => (
    <NativeSelect disabled defaultValue="kg" aria-label="Unit of measure">
      <NativeSelectOption value="kg">kg</NativeSelectOption>
    </NativeSelect>
  ),
  play: async ({ canvasElement }) => {
    const select = within(canvasElement).getByRole("combobox", { name: "Unit of measure" })
    await expect(select).toBeDisabled()
  },
}
