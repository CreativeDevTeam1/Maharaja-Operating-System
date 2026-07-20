import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { toast } from "sonner"
import { Toaster } from "./sonner"
import { Button } from "./button"

const meta = {
  title: "UI/Sonner",
  component: Toaster,
  tags: ["autodocs"],
} satisfies Meta<typeof Toaster>

export default meta
type Story = StoryObj<typeof meta>

export const SuccessNotification: Story = {
  render: () => (
    <>
      <Toaster />
      <Button onClick={() => toast.success("Goods receipt saved")}>Show notification</Button>
    </>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"))
    await expect(await screen.findByText("Goods receipt saved")).toBeInTheDocument()
  },
}
