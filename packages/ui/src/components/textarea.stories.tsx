import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { Textarea } from "./textarea"
import { Label } from "./label"

const meta: Meta<typeof Textarea> = {
  title: "UI/Textarea",
  component: Textarea,
  tags: ["autodocs"],
  argTypes: {
    placeholder: { control: "text" },
    disabled: { control: "boolean" },
    "aria-invalid": { control: "boolean" },
  },
  args: {
    placeholder: "Enter operational notes…",
    disabled: false,
    "aria-label": "Operational notes",
  },
}

export default meta
type Story = StoryObj<typeof Textarea>

export const Default: Story = {
  parameters: {
    ar: { placeholder: "أدخل ملاحظات التشغيل…", "aria-label": "ملاحظات التشغيل" },
  },
  play: async ({ canvasElement }) => {
    const textarea = within(canvasElement).getByRole("textbox", { name: "Operational notes" })
    await userEvent.type(textarea, "Count verified.{Enter}No variance.")
    await expect(textarea).toHaveValue("Count verified.\nNo variance.")
  },
}

export const Disabled: Story = {
  args: { disabled: true, placeholder: "Disabled", "aria-label": "Disabled notes" },
  parameters: { ar: { placeholder: "معطّل", "aria-label": "ملاحظات معطّلة" } },
}

export const Invalid: Story = {
  args: {
    "aria-invalid": true,
    "aria-describedby": "adjustment-reason-error",
  },
  render: (args, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <div className="grid w-full max-w- gap-1.5">
        <Label htmlFor="adjustment-reason">
          {isRtl ? "سبب تسوية المخزون" : "Inventory adjustment reason"}
        </Label>
        <Textarea {...args} id="adjustment-reason" />
        <p id="adjustment-reason-error" className="text-sm text-destructive">
          {isRtl ? "سبب التسوية مطلوب." : "An adjustment reason is required."}
        </p>
      </div>
    )
  },
}

export const AllStates: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="flex w-full max-w- flex-col gap-3">
        <Textarea aria-label={t("Default", "افتراضي")} placeholder={t("Default", "افتراضي")} />
        <Textarea aria-label={t("Disabled", "معطّل")} disabled placeholder={t("Disabled", "معطّل")} />
        <Textarea aria-label={t("Invalid", "غير صحيح")} aria-invalid placeholder={t("Invalid", "غير صحيح")} />
      </div>
    )
  },
}

export const LongArabicContent: Story = {
  globals: { direction: "rtl" },
  parameters: { viewport: { defaultViewport: "mobile" } },
  render: () => (
    <div className="grid w-full max-w-sm gap-1.5" dir="rtl">
      <Label htmlFor="long-waste-reason">سبب تسجيل الهدر</Label>
      <Textarea
        id="long-waste-reason"
        defaultValue="تم تسجيل الهدر بعد مراجعة كمية المكونات المستهلكة ومقارنة العائد الفعلي بالعائد المتوقع لأمر الإنتاج."
      />
    </div>
  ),
}
