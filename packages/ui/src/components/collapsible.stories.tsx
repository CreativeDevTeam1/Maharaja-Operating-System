import type { Meta, StoryObj } from "@storybook/react"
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
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Collapsible className="w-72">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium">{t("Batch Details", "تفاصيل الدفعة")}</h4>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="icon-sm">
              <ChevronsUpDownIcon />
              <span className="sr-only">{t("Toggle", "تبديل")}</span>
            </Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="mt-2 text-sm text-muted-foreground space-y-1">
          <p>{t("Batch #B-2024-001 — Expires 2024-08-15", "الدفعة #B-2024-001 — تنتهي 2024-08-15")}</p>
          <p>{t("Batch #B-2024-002 — Expires 2024-09-01", "الدفعة #B-2024-002 — تنتهي 2024-09-01")}</p>
          <p>{t("Batch #B-2024-003 — Expires 2024-10-20", "الدفعة #B-2024-003 — تنتهي 2024-10-20")}</p>
        </CollapsibleContent>
      </Collapsible>
    )
  },
}
