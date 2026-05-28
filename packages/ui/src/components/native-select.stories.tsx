import type { Meta, StoryObj } from "@storybook/react"
import { NativeSelect, NativeSelectOption, NativeSelectOptGroup } from "./native-select"

const meta: Meta<typeof NativeSelect> = {
  title: "UI/NativeSelect",
  component: NativeSelect,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof NativeSelect>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <NativeSelect defaultValue="" aria-label={t("Unit", "الوحدة")}>
        <NativeSelectOption value="" disabled>{t("Select unit…", "اختر الوحدة…")}</NativeSelectOption>
        <NativeSelectOption value="kg">{t("Kilogram (kg)", "كيلوغرام (كجم)")}</NativeSelectOption>
        <NativeSelectOption value="pcs">{t("Pieces (pcs)", "قطع")}</NativeSelectOption>
        <NativeSelectOption value="ltr">{t("Litre (ltr)", "لتر")}</NativeSelectOption>
      </NativeSelect>
    )
  },
}

export const Small: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <NativeSelect size="sm" defaultValue="kg" aria-label={t("Unit", "الوحدة")}>
        <NativeSelectOption value="kg">{t("kg", "كجم")}</NativeSelectOption>
        <NativeSelectOption value="pcs">{t("pcs", "قطعة")}</NativeSelectOption>
        <NativeSelectOption value="ltr">{t("ltr", "لتر")}</NativeSelectOption>
      </NativeSelect>
    )
  },
}

export const WithGroups: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <NativeSelect defaultValue="" aria-label={t("Category", "الفئة")}>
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
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <NativeSelect disabled defaultValue="kg" aria-label={t("Unit", "الوحدة")}>
        <NativeSelectOption value="kg">{t("kg", "كجم")}</NativeSelectOption>
      </NativeSelect>
    )
  },
}
