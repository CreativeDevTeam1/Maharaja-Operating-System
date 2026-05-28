import type { Meta, StoryObj } from "@storybook/react"
import { Textarea } from "./textarea"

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
    placeholder: "Type something...",
    disabled: false,
  },
}

export default meta
type Story = StoryObj<typeof Textarea>

export const Default: Story = {
  args: { placeholder: "Type something..." },
  parameters: { ar: { placeholder: "اكتب شيئاً..." } },
}

export const Disabled: Story = {
  args: { disabled: true, placeholder: "Disabled" },
  parameters: { ar: { placeholder: "معطّل" } },
}

export const Invalid: Story = {
  args: { "aria-invalid": true, placeholder: "Required field" },
  parameters: { ar: { placeholder: "حقل مطلوب" } },
}

export const AllStates: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-3 w-80">
        <Textarea placeholder={t("Default", "افتراضي")} />
        <Textarea disabled placeholder={t("Disabled", "معطّل")} />
        <Textarea aria-invalid placeholder={t("Invalid", "غير صحيح")} />
      </div>
    )
  },
}
