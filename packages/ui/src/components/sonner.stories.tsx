import type { Meta, StoryObj } from "@storybook/react"

import { Button } from "./button"
import { Toaster } from "./sonner"
import { notify } from "./toast"

const meta = {
  title: "UI/Sonner",
  component: Toaster,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Compatibility alias for AppToaster. New applications should mount AppToaster and publish only through the shared notify API.",
      },
    },
  },
} satisfies Meta<typeof Toaster>

export default meta
type Story = StoryObj<typeof meta>

export const CentralizedManager: Story = {
  render: () => (
    <>
      <Toaster />
      <Button onClick={() => notify.success("Goods receipt saved")}>
        Show notification
      </Button>
    </>
  ),
}
