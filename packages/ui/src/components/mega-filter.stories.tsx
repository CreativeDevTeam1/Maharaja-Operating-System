import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, within } from "@storybook/test"

import { MegaFilter, MegaFilterSection } from "./mega-filter"
import { Input } from "./input"
import { Label } from "./label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select"

const meta: Meta<typeof MegaFilter> = {
  title: "UI/MegaFilter",
  component: MegaFilter,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "One control that opens a Popover holding the advanced, lower-frequency filters " +
          "for a data set. Use it as the trailing control of a CardHeaderFilters row: the page " +
          "keeps only its high-frequency filters visible, and new dimensions go into a section " +
          "here rather than adding another header control or a page-level filter card. Values " +
          "are staged and committed on Apply.",
      },
    },
  },
  argTypes: {
    width: { control: "select", options: ["full", "content"] },
    size: { control: "select", options: ["sm", "default"] },
    disabled: { control: "boolean" },
  },
  args: { width: "content", size: "default", disabled: false },
}

export default meta
type Story = StoryObj<typeof MegaFilter>

const copy = {
  ltr: {
    label: "More filters",
    apply: "Apply filters",
    reset: "Reset filters",
    document: "Document",
    type: "Type",
    status: "Status",
    range: "Value range",
    min: "Min value",
    max: "Max value",
  },
  rtl: {
    label: "عوامل تصفية إضافية",
    apply: "تطبيق عوامل التصفية",
    reset: "إعادة تعيين",
    document: "المستند",
    type: "النوع",
    status: "الحالة",
    range: "نطاق القيمة",
    min: "أقل قيمة",
    max: "أعلى قيمة",
  },
} as const

type Draft = { type: string; status: string; min: string; max: string }
const emptyDraft: Draft = { type: "all", status: "all", min: "", max: "" }

/** Stages values locally and commits them on Apply, like a real consumer. */
function MegaFilterDemo({ isRtl, ...props }: { isRtl: boolean } & Partial<React.ComponentProps<typeof MegaFilter>>) {
  const t = copy[isRtl ? "rtl" : "ltr"]
  const [applied, setApplied] = React.useState<Draft>(emptyDraft)
  const [draft, setDraft] = React.useState<Draft>(emptyDraft)

  const activeCount =
    (applied.type !== "all" ? 1 : 0) +
    (applied.status !== "all" ? 1 : 0) +
    (applied.min ? 1 : 0) +
    (applied.max ? 1 : 0)

  return (
    <div className="flex flex-col items-start gap-3">
      <MegaFilter
        {...props}
        label={t.label}
        applyLabel={t.apply}
        resetLabel={t.reset}
        activeCount={activeCount}
        onOpenChange={(open) => {
          // Re-seed the draft from the applied values each time it opens.
          if (open) setDraft(applied)
        }}
        onApply={() => setApplied(draft)}
        onReset={() => setDraft(emptyDraft)}
      >
        <MegaFilterSection title={t.document}>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs">{t.type}</Label>
            <Select value={draft.type} onValueChange={(type) => setDraft((c) => ({ ...c, type }))}>
              <SelectTrigger aria-label={t.type}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{isRtl ? "الكل" : "All types"}</SelectItem>
                <SelectItem value="Standard">{isRtl ? "قياسي" : "Standard"}</SelectItem>
                <SelectItem value="Credit Note">{isRtl ? "إشعار دائن" : "Credit Note"}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs">{t.status}</Label>
            <Select value={draft.status} onValueChange={(status) => setDraft((c) => ({ ...c, status }))}>
              <SelectTrigger aria-label={t.status}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{isRtl ? "الكل" : "All statuses"}</SelectItem>
                <SelectItem value="Paid">{isRtl ? "مسدد" : "Paid"}</SelectItem>
                <SelectItem value="Overdue">{isRtl ? "متأخر" : "Overdue"}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </MegaFilterSection>

        <MegaFilterSection title={t.range}>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs" htmlFor="mega-min">{t.min}</Label>
            <Input id="mega-min" type="number" dir="ltr" value={draft.min} onChange={(e) => setDraft((c) => ({ ...c, min: e.target.value }))} />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs" htmlFor="mega-max">{t.max}</Label>
            <Input id="mega-max" type="number" dir="ltr" value={draft.max} onChange={(e) => setDraft((c) => ({ ...c, max: e.target.value }))} />
          </div>
        </MegaFilterSection>
      </MegaFilter>

      <p data-testid="applied-summary" className="text-xs text-muted-foreground">
        {`${applied.type} · ${applied.status} · ${applied.min || "—"} · ${applied.max || "—"}`}
      </p>
    </div>
  )
}

export const Default: Story = {
  render: (args, context) => (
    <MegaFilterDemo {...args} isRtl={context.globals.direction === "rtl"} />
  ),
  play: async ({ canvasElement, globals }) => {
    const t = copy[globals.direction === "rtl" ? "rtl" : "ltr"]
    const canvas = within(canvasElement)

    // Assert the closed, unfiltered starting state only. Opening and driving
    // the portalled panel is left to the Playwright spec, which handles the
    // portal and Radix's toggle timing far more reliably than userEvent.
    const trigger = canvas.getByRole("button", { name: t.label })
    await expect(trigger).toBeVisible()
    await expect(canvas.queryByRole("group", { name: t.label })).toBeNull()
    await expect(canvas.getByTestId("applied-summary")).toHaveTextContent("all · all · — · —")

    canvasElement.setAttribute("data-play-complete", "true")
  },
}

export const WithActiveFilters: Story = {
  render: (args, context) => (
    <MegaFilterDemo {...args} isRtl={context.globals.direction === "rtl"} defaultOpen />
  ),
}

export const Disabled: Story = {
  render: (args, context) => (
    <MegaFilterDemo {...args} disabled isRtl={context.globals.direction === "rtl"} />
  ),
}

export const InFilterRow: Story = {
  render: (args, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <div className="grid w-full min-w-0 grid-cols-1 items-end gap-2 sm:w-auto sm:grid-cols-3">
        <div className="min-w-0 space-y-1.5 sm:min-w-36">
          <Label className="block text-start text-xs">{isRtl ? "العرض" : "View"}</Label>
          <Select defaultValue="invoices">
            <SelectTrigger aria-label={isRtl ? "العرض" : "View"}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="invoices">{isRtl ? "الفواتير" : "Purchase invoices"}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-1.5 sm:min-w-36">
          <Label className="block text-start text-xs">{isRtl ? "التصدير المالي" : "Finance export"}</Label>
          <Select defaultValue="all">
            <SelectTrigger aria-label={isRtl ? "التصدير المالي" : "Finance export"}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{isRtl ? "الكل" : "All"}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <MegaFilterDemo {...args} width="full" isRtl={isRtl} />
      </div>
    )
  },
}
