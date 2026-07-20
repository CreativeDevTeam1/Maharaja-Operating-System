import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "./collapsible"
import { Button } from "./button"
import { ChevronsUpDownIcon } from "lucide-react"

const meta: Meta<typeof Collapsible> = {
  title: "UI/Collapsible",
  component: Collapsible,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Collapsible>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <Collapsible className="w-full max-w-">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium">
            {t("Batch Details", "تفاصيل الدفعة")}
          </h4>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="icon-sm">
              <ChevronsUpDownIcon />
              <span className="sr-only">{t("Toggle", "تبديل")}</span>
            </Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="mt-2 space-y-1 text-sm text-muted-foreground">
          <p>
            {t(
              "Batch #B-2026-001 — Expires 2026-08-15",
              "الدفعة #B-2026-001 — تنتهي 2026-08-15",
            )}
          </p>
          <p>
            {t(
              "Batch #B-2026-002 — Expires 2026-09-01",
              "الدفعة #B-2026-002 — تنتهي 2026-09-01",
            )}
          </p>
        </CollapsibleContent>
      </Collapsible>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button", { name: "Toggle" })
    await expect(canvas.queryByText(/Batch #B-2026-001/)).not.toBeInTheDocument()
    trigger.focus()
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByText(/Batch #B-2026-001/)).toBeVisible()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
  },
}
