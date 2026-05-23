import type { Meta, StoryObj } from "@storybook/react"
import { Input } from "./input"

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
    placeholder: "Type something...",
    size: "default",
    disabled: false,
  },
}




export default meta
type Story = StoryObj<typeof Input>

export const Default: Story = {
  args: { placeholder: "Type something..." },
  parameters: { ar: { placeholder: "اكتب شيئاً..." } },
}

export const Disabled: Story = {
  args: { disabled: true, placeholder: "Disabled" },
  parameters: { ar: { placeholder: "معطّل" } },
}

export const Invalid: Story = {
  args: { "aria-invalid": true, placeholder: "Invalid value" },
  parameters: { ar: { placeholder: "قيمة غير صحيحة" } },
}

export const Password: Story = {
  args: { type: "password", placeholder: "Enter your password" },
  parameters: { ar: { placeholder: "أدخل كلمة المرور" } },
}

export const Email: Story = {
  args: { type: "email", placeholder: "name@example.com" },
  parameters: { ar: { placeholder: "الاسم@المثال.com" } },
}

export const WithFile: Story = {
  args: { type: "file" },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-3 w-80">
        <Input size="xs" placeholder={t("Extra small", "صغير جداً")} />
        <Input size="sm" placeholder={t("Small", "صغير")} />
        <Input size="default" placeholder={t("Default", "عادي")} />
        <Input size="lg" placeholder={t("Large", "كبير")} />
      </div>
    )
  },
}

export const AllStates: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-3 w-80">
        <Input placeholder={t("Default", "افتراضي")} />
        <Input placeholder={t("Focused", "مركّز")} autoFocus />
        <Input disabled placeholder={t("Disabled", "معطّل")} />
        <Input aria-invalid placeholder={t("Invalid", "غير صحيح")} />
        <Input type="password" placeholder={t("Password", "كلمة المرور")} />
      </div>
    )
  },
}
