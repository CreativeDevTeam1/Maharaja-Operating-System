import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { HoverCard, HoverCardTrigger, HoverCardContent } from "./hover-card"
import { Button } from "./button"

const meta: Meta<typeof HoverCard> = {
  title: "UI/HoverCard",
  component: HoverCard,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof HoverCard>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <HoverCard>
        <HoverCardTrigger asChild>
          <Button variant="link">{t("@inventory_manager", "@مدير_المخزون")}</Button>
        </HoverCardTrigger>
        <HoverCardContent>
          <div className="space-y-1">
            <h4 className="text-sm font-semibold">{t("Inventory Manager", "مدير المخزون")}</h4>
            <p className="text-sm text-muted-foreground">
              {t("Manages stock levels, goods receipts, and dispatch queues.", "يدير مستويات المخزون وإيصالات البضائع وقوائم الإرسال.")}
            </p>
          </div>
        </HoverCardContent>
      </HoverCard>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button")
    await userEvent.hover(trigger)
    // HoverCardContent has no semantic role — match the heading text instead.
    const heading = await screen.findByText(/Inventory Manager|مدير المخزون/, undefined, { timeout: 2000 })
    await expect(heading).toBeInTheDocument()
  },
}
