import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, screen, userEvent, waitFor, within } from "@storybook/test"

import { WorkflowDialogContent } from "./workflow-dialog"
import { Dialog, DialogTrigger } from "./dialog"
import { Button } from "./button"
import { Input } from "./input"
import { Label } from "./label"

const meta: Meta<typeof WorkflowDialogContent> = {
  title: "UI/WorkflowDialogContent",
  component: WorkflowDialogContent,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Shell for multi-step and multi-field editing workflows, built on the shared Dialog. " +
          "The caller owns open state so in-progress work can be guarded: set `closeDisabled` " +
          "to block the close button, Escape, and outside presses while saving.",
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof WorkflowDialogContent>

const copy = {
  ltr: { open: "Create batch", title: "Create New Batch", close: "Close batch workflow", name: "Batch name" },
  rtl: { open: "إنشاء دفعة", title: "إنشاء دفعة جديدة", close: "إغلاق سير عمل الدفعة", name: "اسم الدفعة" },
} as const

function WorkflowDemo({ isRtl, closeDisabled = false }: { isRtl: boolean; closeDisabled?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const t = copy[isRtl ? "rtl" : "ltr"]
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>{t.open}</Button>
      </DialogTrigger>
      <WorkflowDialogContent
        title={t.title}
        description={isRtl ? "املأ الحقول ثم احفظ." : "Fill in the fields, then save."}
        closeLabel={t.close}
        closeDisabled={closeDisabled}
        onClose={() => setOpen(false)}
      >
        <form className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="workflow-batch-name">{t.name}</Label>
            <Input id="workflow-batch-name" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="workflow-batch-qty">{isRtl ? "الكمية بالجرام" : "Quantity (g)"}</Label>
            <Input id="workflow-batch-qty" type="number" dir="ltr" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {isRtl ? "إلغاء" : "Cancel"}
            </Button>
            <Button type="submit">{isRtl ? "حفظ" : "Save"}</Button>
          </div>
        </form>
      </WorkflowDialogContent>
    </Dialog>
  )
}

export const Default: Story = {
  render: (_, context) => <WorkflowDemo isRtl={context.globals.direction === "rtl"} />,
  play: async ({ canvasElement, globals }) => {
    const t = copy[globals.direction === "rtl" ? "rtl" : "ltr"]
    const canvas = within(canvasElement)

    const trigger = canvas.getByRole("button", { name: t.open })
    await userEvent.click(trigger)

    const dialog = await screen.findByRole("dialog", { name: t.title })
    await expect(dialog).toBeVisible()

    // Focus is trapped inside the workflow.
    await userEvent.tab()
    await expect(dialog.contains(document.activeElement)).toBe(true)

    // The exit animation keeps the node mounted briefly after Escape.
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(trigger).toHaveFocus()

    canvasElement.setAttribute("data-play-complete", "true")
  },
}

/** While saving, dismissal is blocked so in-flight work is never interrupted. */
export const CloseDisabled: Story = {
  render: (_, context) => (
    <WorkflowDemo isRtl={context.globals.direction === "rtl"} closeDisabled />
  ),
  play: async ({ canvasElement, globals }) => {
    const t = copy[globals.direction === "rtl" ? "rtl" : "ltr"]
    const canvas = within(canvasElement)

    await userEvent.click(canvas.getByRole("button", { name: t.open }))
    const dialog = await screen.findByRole("dialog", { name: t.title })

    await expect(screen.getByRole("button", { name: t.close })).toBeDisabled()
    await userEvent.keyboard("{Escape}")
    await expect(dialog).toBeVisible()

    canvasElement.setAttribute("data-play-complete", "true")
  },
}
