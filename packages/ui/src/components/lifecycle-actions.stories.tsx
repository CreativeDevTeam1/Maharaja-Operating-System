import type { Meta, StoryObj } from "@storybook/react"
import { expect, fn, userEvent, within } from "@storybook/test"

import { LifecycleActions } from "./lifecycle-actions"

const meta = {
  title: "UI/LifecycleActions",
  component: LifecycleActions,
  tags: ["autodocs"],
  args: {
    isActive: true,
    labels: {
      activate: "Activate user",
      deactivate: "Deactivate user",
      delete: "Delete user",
      group: "Lifecycle actions for user",
    },
    onActivate: fn(),
    onDeactivate: fn(),
    onDelete: fn(),
  },
  parameters: {
    ar: {
      labels: {
        activate: "تنشيط المستخدم",
        deactivate: "إلغاء تنشيط المستخدم",
        delete: "حذف المستخدم",
        group: "إجراءات دورة حياة المستخدم",
      },
    },
  },
} satisfies Meta<typeof LifecycleActions>

export default meta
type Story = StoryObj<typeof meta>

export const Active: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const activate = canvas.getByRole("button", { name: args.labels.activate })
    const deactivate = canvas.getByRole("button", { name: args.labels.deactivate })
    const remove = canvas.getByRole("button", { name: args.labels.delete })

    await expect(activate).toBeDisabled()
    await expect(deactivate).toBeEnabled()
    await expect(remove).toBeDisabled()
    await userEvent.click(deactivate)
    await expect(args.onDeactivate).toHaveBeenCalledOnce()
  },
}

export const Inactive: Story = {
  args: { isActive: false },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const activate = canvas.getByRole("button", { name: args.labels.activate })
    const deactivate = canvas.getByRole("button", { name: args.labels.deactivate })
    const remove = canvas.getByRole("button", { name: args.labels.delete })

    await expect(activate).toBeEnabled()
    await expect(deactivate).toBeDisabled()
    await expect(remove).toBeEnabled()
  },
}

export const Pending: Story = {
  args: { isActive: false, pendingAction: "activate" },
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole("button")
    await expect(buttons).toHaveLength(3)
    for (const button of buttons) await expect(button).toBeDisabled()
  },
}
