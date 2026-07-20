import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { NotificationBell } from "./notification-bell"

const meta = {
  title: "UI/NotificationBell",
  component: NotificationBell,
  tags: ["autodocs"],
  args: {
    items: [
      {
        id: "request",
        kind: "info",
        title: "Kitchen request submitted",
        message: "KR-2026-00314 requires review.",
        time: "09:10",
        unread: true,
        priority: "Normal",
      },
    ],
  },
} satisfies Meta<typeof NotificationBell>

export default meta
type Story = StoryObj<typeof meta>

export const Unread: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /notifications|الإشعارات/i }))
    await expect(await screen.findByText(/kitchen request submitted/i)).toBeInTheDocument()
  },
}

export const NoUnread: Story = {
  args: {
    items: [
      {
        id: "complete",
        kind: "success",
        title: "Production batch finalized",
        time: "08:30",
      },
    ],
  },
}
