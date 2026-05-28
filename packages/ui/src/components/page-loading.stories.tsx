import type { Meta, StoryObj } from "@storybook/react"
import { PageLoading } from "./page-loading"

const meta: Meta<typeof PageLoading> = {
  title: "UI/PageLoading",
  component: PageLoading,
  tags: ["autodocs"],
  argTypes: {
    label: { control: "text" },
    description: { control: "text" },
    fullscreen: { control: "boolean" },
  },
  args: { label: "Loading…", fullscreen: false },
}

export default meta
type Story = StoryObj<typeof PageLoading>

export const Default: Story = {
  args: { label: "Loading…", fullscreen: false },
  parameters: { ar: { label: "جارٍ التحميل…" } },
}

export const WithDescription: Story = {
  args: {
    label: "Loading inventory…",
    description: "Fetching the latest stock levels.",
    fullscreen: false,
  },
  parameters: {
    ar: {
      label: "جارٍ تحميل المخزون…",
      description: "جارٍ جلب أحدث مستويات المخزون.",
    },
  },
}
