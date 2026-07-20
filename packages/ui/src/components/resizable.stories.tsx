import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "./resizable"

const meta: Meta<typeof ResizablePanelGroup> = {
  title: "UI/Resizable",
  component: ResizablePanelGroup,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof ResizablePanelGroup>

export const Horizontal: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <ResizablePanelGroup
        orientation="horizontal"
        className="h-48 w-full max-w-[480px] rounded-lg border"
      >
        <ResizablePanel defaultSize={40}>
          <div className="flex h-full items-center justify-center overflow-auto p-4 text-sm text-muted-foreground">
            {t("Inventory list panel", "لوحة قائمة المخزون")}
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle aria-label={t("Resize inventory panels", "تغيير حجم لوحات المخزون")} />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center overflow-auto p-4 text-sm text-muted-foreground">
            {t("Stock detail panel", "لوحة تفاصيل المخزون")}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const separator = canvas.getByRole("separator", { name: "Resize inventory panels" })
    const before = separator.getAttribute("aria-valuenow")
    separator.focus()
    await userEvent.keyboard("{ArrowRight}")
    await expect(separator).toHaveFocus()
    await expect(separator.getAttribute("aria-valuenow")).not.toBe(before)
  },
}

export const Vertical: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <ResizablePanelGroup
        orientation="vertical"
        className="h-64 w-full max-w-80 rounded-lg border"
      >
        <ResizablePanel defaultSize={40}>
          <div className="flex h-full items-center justify-center overflow-auto p-4 text-sm text-muted-foreground">
            {t("Production orders", "أوامر الإنتاج")}
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle aria-label={t("Resize production panels", "تغيير حجم لوحات الإنتاج")} />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center overflow-auto p-4 text-sm text-muted-foreground">
            {t("Production order details", "تفاصيل أمر الإنتاج")}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    )
  },
}
