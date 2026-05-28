import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { Popover, PopoverTrigger, PopoverContent, PopoverHeader, PopoverTitle, PopoverDescription } from "./popover"
import { Button } from "./button"

const meta: Meta<typeof Popover> = {
  title: "UI/Popover",
  component: Popover,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Popover>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">{t("Filter", "تصفية")}</Button>
        </PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>{t("Filter Results", "تصفية النتائج")}</PopoverTitle>
            <PopoverDescription>{t("Narrow down the dispatch queue by branch or priority.", "تضييق قائمة الانتظار حسب الفرع أو الأولوية.")}</PopoverDescription>
          </PopoverHeader>
          <p className="text-sm text-muted-foreground">{t("Filter controls go here.", "أدوات التصفية هنا.")}</p>
        </PopoverContent>
      </Popover>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button")
    await userEvent.click(trigger)
    const popover = await screen.findByRole("dialog")
    await expect(popover).toHaveAttribute("data-state", "open")
  },
}

export const Minimal: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="sm">{t("More info", "مزيد من المعلومات")}</Button>
        </PopoverTrigger>
        <PopoverContent className="w-56">
          <p className="text-sm text-muted-foreground">
            {t(
              "FEFO: First Expired, First Out. Batches with the nearest expiry are dispatched first.",
              "FEFO: الأول انتهاءً، الأول صرفاً. يُصرف أولاً الأقرب تاريخ انتهاء.",
            )}
          </p>
        </PopoverContent>
      </Popover>
    )
  },
}
