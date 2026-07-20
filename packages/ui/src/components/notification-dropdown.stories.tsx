import type { Meta, StoryObj } from "@storybook/react"
import { fn, within, userEvent, expect } from "@storybook/test"
import { NotificationDropdown, type NotificationItem } from "./notification-dropdown"

const items: NotificationItem[] = [
  {
    id: "expiry",
    kind: "warning",
    title: "Batch nearing expiry",
    message: "BASMATI-2026-071 expires in 3 days.",
    time: "08:40",
    unread: true,
    priority: "High",
  },
  {
    id: "wac",
    kind: "urgent",
    title: "WAC price spike",
    message: "Tomato paste increased 18.4% above the 30-day average.",
    time: "08:27",
    unread: true,
    priority: "Critical",
  },
  {
    id: "receipt",
    kind: "success",
    title: "Goods receipt saved",
    message: "GR-2026-00819 was added to Main Inventory.",
    time: "07:55",
  },
]

const meta = {
  title: "UI/NotificationDropdown",
  component: NotificationDropdown,
  tags: ["autodocs"],
  args: {
    items,
    viewAllHref: "#notifications",
    onMarkAllRead: fn(),
  },
} satisfies Meta<typeof NotificationDropdown>

export default meta
type Story = StoryObj<typeof meta>

export const OperationalNotifications: Story = {
  play: async ({ canvasElement, args }) => {
    const markAll = within(canvasElement).getByRole("button", { name: /mark all|تحديد الكل/i })
    await userEvent.click(markAll)
    await expect(args.onMarkAllRead).toHaveBeenCalledOnce()
  },
}

export const Empty: Story = {
  args: { items: [], viewAllHref: undefined, onMarkAllRead: undefined },
}

export const LongArabicContent: Story = {
  globals: { direction: "rtl" },
  args: {
    items: [
      {
        id: "arabic",
        kind: "warning",
        title: "دفعة تقترب من تاريخ انتهاء الصلاحية",
        message: "دفعة أرز بسمتي بالمخزون الرئيسي ستنتهي خلال ثلاثة أيام وتتطلب مراجعة فورية.",
        time: "٠٨:٤٠",
        unread: true,
        priority: "High",
      },
    ],
  },
}
