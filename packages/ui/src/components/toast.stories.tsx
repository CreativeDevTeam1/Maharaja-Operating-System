import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { AppToaster, notify } from "./toast"
import { Button } from "./button"

const meta = {
  title: "UI/AppToaster",
  component: AppToaster,
  tags: ["autodocs"],
} satisfies Meta<typeof AppToaster>

export default meta
type Story = StoryObj<typeof meta>

export const SemanticStates: Story = {
  render: (_, context) => {
    const rtl = context.globals.direction === "rtl"
    return (
      <>
        <AppToaster />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => notify.success(rtl ? "تم حفظ استلام البضاعة" : "Goods receipt saved")}>
            {rtl ? "نجاح" : "Success"}
          </Button>
          <Button variant="outline" onClick={() => notify.warning(rtl ? "دفعة تقترب من الانتهاء" : "Batch nearing expiry")}>
            {rtl ? "تحذير" : "Warning"}
          </Button>
          <Button variant="destructive" onClick={() => notify.error(rtl ? "تعذر حفظ حركة المخزون" : "Stock movement could not be saved")}>
            {rtl ? "خطأ" : "Error"}
          </Button>
        </div>
      </>
    )
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Success" }))
    await expect(await screen.findByText("Goods receipt saved")).toBeInTheDocument()
  },
}
