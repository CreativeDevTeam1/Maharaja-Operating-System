import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "./tooltip"
import { Button } from "./button"

const meta: Meta<typeof Tooltip> = {
  title: "UI/Tooltip",
  component: Tooltip,
  tags: ["autodocs"],
  decorators: [(Story) => <TooltipProvider><Story /></TooltipProvider>],
}

export default meta
type Story = StoryObj<typeof Tooltip>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline">{t("Hover me", "مرر عليّ")}</Button>
        </TooltipTrigger>
        <TooltipContent>{t("Approve dispatch request", "اعتماد طلب الصرف")}</TooltipContent>
      </Tooltip>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button")
    await userEvent.hover(trigger)
    const tooltip = await screen.findByRole("tooltip", undefined, { timeout: 2000 })
    await expect(tooltip).toBeInTheDocument()
  },
}

export const Sides: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex items-center justify-center gap-8 p-16">
        {(["top", "right", "bottom", "left"] as const).map((side) => (
          <Tooltip key={side}>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm">{side}</Button>
            </TooltipTrigger>
            <TooltipContent side={side}>{t(`Tooltip on ${side}`, `تلميح من ${side}`)}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    )
  },
}
