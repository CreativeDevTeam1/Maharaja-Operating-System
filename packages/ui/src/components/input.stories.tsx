import type { FormEvent } from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, fn, userEvent, within } from "@storybook/test"
import { Input } from "./input"
import { Button } from "./button"
import { Label } from "./label"

const meta: Meta<typeof Input> = {
  title: "UI/Input",
  component: Input,
  tags: ["autodocs"],
  argTypes: {
    type: {
      control: "select",
      options: ["text", "email", "password", "number", "search", "tel", "url"],
    },
    size: {
      control: "select",
      options: ["xs", "sm", "default", "lg"],
    },
    placeholder: { control: "text" },
    disabled: { control: "boolean" },
    "aria-invalid": { control: "boolean" },
  },
  args: {
    type: "text",
    placeholder: "Type something…",
    size: "default",
    disabled: false,
    "aria-label": "Operational input",
  },
}

export default meta
type Story = StoryObj<typeof Input>

export const Default: Story = {
  parameters: { ar: { placeholder: "اكتب شيئًا…", "aria-label": "حقل العمليات" } },
}

export const Disabled: Story = {
  args: { disabled: true, placeholder: "Disabled" },
  parameters: { ar: { placeholder: "معطّل", "aria-label": "حقل معطّل" } },
}

export const Invalid: Story = {
  args: {
    "aria-invalid": true,
    placeholder: "Invalid value",
    "aria-describedby": "input-error",
  },
  render: (args, context) => (
    <div className="grid w-full max-w- gap-1.5">
      <Input
        {...args}
        aria-label={context.globals.direction === "rtl" ? "الكمية" : "Quantity"}
      />
      <p id="input-error" className="text-sm text-destructive">
        {context.globals.direction === "rtl"
          ? "أدخل كمية أكبر من صفر."
          : "Enter a quantity greater than zero."}
      </p>
    </div>
  ),
}

export const Password: Story = {
  args: { type: "password", placeholder: "Enter your password", "aria-label": "Password" },
  parameters: { ar: { placeholder: "أدخل كلمة المرور", "aria-label": "كلمة المرور" } },
}

export const Email: Story = {
  args: { type: "email", placeholder: "name@example.com", "aria-label": "Email" },
  parameters: { ar: { placeholder: "الاسم@example.com", "aria-label": "البريد الإلكتروني" } },
}

export const WithFile: Story = {
  args: { type: "file", "aria-label": "Supplier delivery document" },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="flex w-full max-w- flex-col gap-3">
        <Input size="xs" aria-label={t("Extra small", "صغير جدًا")} placeholder={t("Extra small", "صغير جدًا")} />
        <Input size="sm" aria-label={t("Small", "صغير")} placeholder={t("Small", "صغير")} />
        <Input size="default" aria-label={t("Default", "افتراضي")} placeholder={t("Default", "افتراضي")} />
        <Input size="lg" aria-label={t("Large", "كبير")} placeholder={t("Large", "كبير")} />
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
        <Input aria-label={t("Default", "افتراضي")} placeholder={t("Default", "افتراضي")} />
        <Input aria-label={t("Focused", "مركّز")} placeholder={t("Focused", "مركّز")} autoFocus />
        <Input aria-label={t("Disabled", "معطّل")} disabled placeholder={t("Disabled", "معطّل")} />
        <Input aria-label={t("Invalid", "غير صحيح")} aria-invalid placeholder={t("Invalid", "غير صحيح")} />
        <Input aria-label={t("Password", "كلمة المرور")} type="password" placeholder={t("Password", "كلمة المرور")} />
      </div>
    )
  },
}

const formSubmitted = fn()

export const FormContextAndSafeButton: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      formSubmitted()
    }
    return (
      <form onSubmit={handleSubmit} className="grid w-full max-w- gap-3">
        <Label htmlFor="received-quantity">{t("Received quantity", "الكمية المستلمة")}</Label>
        <Input id="received-quantity" name="quantity" type="number" required min="0.01" step="0.01" />
        <div className="flex gap-2">
          <Button>{t("Save draft", "حفظ المسودة")}</Button>
          <Button type="submit">{t("Submit receipt", "إرسال الاستلام")}</Button>
        </div>
      </form>
    )
  },
  play: async ({ canvasElement }) => {
    formSubmitted.mockClear()
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole("button", { name: "Save draft" }))
    await expect(formSubmitted).not.toHaveBeenCalled()
    await userEvent.type(canvas.getByLabelText("Received quantity"), "25")
    await userEvent.click(canvas.getByRole("button", { name: "Submit receipt" }))
    await expect(formSubmitted).toHaveBeenCalledTimes(1)
  },
}
