import type { Meta, StoryObj } from "@storybook/react"
import { Field, FieldLabel, FieldDescription, FieldError, FieldGroup, FieldSet, FieldLegend } from "./field"
import { Input } from "./input"

const meta: Meta<typeof Field> = {
  title: "UI/Field",
  component: Field,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Field>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Field className="w-72">
        <FieldLabel htmlFor="sku">{t("SKU", "رمز المنتج")}</FieldLabel>
        <Input id="sku" placeholder={t("e.g. SKU-001", "مثال: رمز-001")} />
      </Field>
    )
  },
}

export const WithDescription: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Field className="w-72">
        <FieldLabel htmlFor="quantity">{t("Quantity", "الكمية")}</FieldLabel>
        <Input id="quantity" type="number" placeholder="0" />
        <FieldDescription>{t("Enter the quantity in kilograms.", "أدخل الكمية بالكيلوغرام.")}</FieldDescription>
      </Field>
    )
  },
}

export const WithError: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Field className="w-72">
        <FieldLabel htmlFor="cost">{t("Unit Cost", "تكلفة الوحدة")}</FieldLabel>
        <Input id="cost" aria-invalid="true" defaultValue="-5" />
        <FieldError>{t("Cost must be a positive number.", "يجب أن تكون التكلفة رقمًا موجبًا.")}</FieldError>
      </Field>
    )
  },
}

export const FieldGroupExample: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <FieldSet className="w-80">
        <FieldLegend>{t("Item Details", "تفاصيل الصنف")}</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="item-name">{t("Name", "الاسم")}</FieldLabel>
            <Input id="item-name" placeholder={t("Item name", "اسم الصنف")} />
          </Field>
          <Field>
            <FieldLabel htmlFor="item-unit">{t("Unit", "الوحدة")}</FieldLabel>
            <Input id="item-unit" placeholder={t("kg / pcs", "كجم / قطعة")} />
          </Field>
        </FieldGroup>
      </FieldSet>
    )
  },
}
