import type { Meta, StoryObj } from "@storybook/react"
import { InlineLoading } from "./inline-loading"

const meta: Meta<typeof InlineLoading> = {
  title: "UI/InlineLoading",
  component: InlineLoading,
  tags: ["autodocs"],
  argTypes: {
    label: { control: "text" },
  },
  args: { label: "Loading…" },
}

export default meta
type Story = StoryObj<typeof InlineLoading>

export const Default: Story = {
  args: { label: "Loading…" },
  parameters: { ar: { label: "جارٍ التحميل…" } },
}

export const Saving: Story = {
  args: { label: "Saving…" },
  parameters: { ar: { label: "جارٍ الحفظ…" } },
}

export const Processing: Story = {
  args: { label: "Processing dispatch…" },
  parameters: { ar: { label: "جارٍ معالجة الإرسال…" } },
}
