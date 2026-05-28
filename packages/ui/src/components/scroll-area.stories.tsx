import type { Meta, StoryObj } from "@storybook/react"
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
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ScrollArea className="h-48 w-64 rounded-md border p-3">
        {Array.from({ length: 20 }, (_, i) => (
          <div key={i} className="py-1.5 text-sm border-b last:border-0">
            {t(`SKU-${String(i + 1).padStart(3, "0")} – Item ${i + 1}`, `رمز-${String(i + 1).padStart(3, "0")} – منتج ${i + 1}`)}
          </div>
        ))}
      </ScrollArea>
    )
  },
}

export const Horizontal: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ScrollArea className="w-64 rounded-md border p-3">
        <div className="flex gap-3" style={{ width: "600px" }}>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="shrink-0 w-24 h-16 rounded-md bg-muted flex items-center justify-center text-xs">
              {t(`Col ${i + 1}`, `عمود ${i + 1}`)}
            </div>
          ))}
        </div>
      </ScrollArea>
    )
  },
}
