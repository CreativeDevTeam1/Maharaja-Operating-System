import type { Meta, StoryObj } from "@storybook/react"
import { expect, within } from "@storybook/test"
import { ScrollArea } from "./scroll-area"

const meta: Meta<typeof ScrollArea> = {
  title: "UI/ScrollArea",
  component: ScrollArea,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof ScrollArea>

export const Vertical: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <ScrollArea
        className="h-48 w-64 rounded-md border"
        viewportProps={{
          role: "region",
          "aria-label": t("Scrollable SKU list", "قائمة الأصناف القابلة للتمرير"),
          className: "p-3",
        }}
      >
        {Array.from({ length: 20 }, (_, index) => (
          <div key={index} className="border-b py-1.5 text-sm last:border-0">
            {t(
              `SKU-${String(index + 1).padStart(3, "0")} – Item ${index + 1}`,
              `SKU-${String(index + 1).padStart(3, "0")} – صنف ${index + 1}`,
            )}
          </div>
        ))}
      </ScrollArea>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole("region", { name: "Scrollable SKU list" })
    region.focus()
    await expect(region).toHaveFocus()
    await expect(region.scrollHeight).toBeGreaterThan(region.clientHeight)
  },
}

export const Horizontal: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <ScrollArea
        scrollbars="horizontal"
        className="w-64 rounded-md border"
        viewportProps={{
          role: "region",
          "aria-label": t("Scrollable reporting columns", "أعمدة التقارير القابلة للتمرير"),
          className: "p-3",
        }}
      >
        <div className="flex w-[600px] gap-3">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="flex h-16 w-24 shrink-0 items-center justify-center rounded-md bg-muted text-xs"
            >
              {t(`Column ${index + 1}`, `عمود ${index + 1}`)}
            </div>
          ))}
        </div>
      </ScrollArea>
    )
  },
}

export const BothAxes: Story = {
  render: () => (
    <ScrollArea
      scrollbars="both"
      className="h-48 w-64 rounded-md border"
      viewportProps={{
        role: "region",
        "aria-label": "Inventory report",
        className: "p-3",
      }}
    >
      <div className="grid w-[600px] grid-cols-6 gap-2">
        {Array.from({ length: 60 }, (_, index) => (
          <div key={index} className="rounded bg-muted p-2 text-xs">
            Cell {index + 1}
          </div>
        ))}
      </div>
    </ScrollArea>
  ),
}
