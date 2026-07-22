import type { Meta, StoryObj } from "@storybook/react"
import { expect, fn, screen, userEvent, within } from "@storybook/test"

import { Button } from "./button"
import { DestructiveActionDialog } from "./destructive-action-dialog"

const confirmAction = fn(async () => undefined)

const meta = {
  title: "UI/DestructiveActionDialog",
  component: DestructiveActionDialog,
  tags: ["autodocs"],
  args: {
    trigger: <Button variant="destructive">Deactivate account</Button>,
    title: "Deactivate this account?",
    description: "The user will lose access immediately. No changes are made until you confirm.",
    consequence: "Their account history remains available and the account can be reactivated later.",
    cancelLabel: "Cancel",
    confirmLabel: "Deactivate User",
    pendingLabel: "Deactivating…",
    fallbackErrorMessage: "The account could not be deactivated.",
    onConfirm: confirmAction,
  },
  parameters: {
    ar: {
      trigger: <Button variant="destructive">إلغاء تنشيط الحساب</Button>,
      title: "إلغاء تنشيط هذا الحساب؟",
      description: "سيفقد المستخدم إمكانية الوصول فوراً. لن يتم تطبيق أي تغيير قبل التأكيد.",
      consequence: "سيظل سجل الحساب متاحاً ويمكن إعادة تنشيط الحساب لاحقاً.",
      cancelLabel: "إلغاء",
      confirmLabel: "إلغاء تنشيط المستخدم",
      pendingLabel: "جارٍ إلغاء التنشيط…",
      fallbackErrorMessage: "تعذر إلغاء تنشيط الحساب.",
    },
  },
} satisfies Meta<typeof DestructiveActionDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    confirmAction.mockClear()
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button", { name: "Deactivate account" })

    await userEvent.click(trigger)
    let dialog = await screen.findByRole("alertdialog", { name: "Deactivate this account?" })
    await expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus()
    await userEvent.keyboard("{Escape}")
    await expect(dialog).not.toBeInTheDocument()
    await expect(trigger).toHaveFocus()

    await userEvent.click(trigger)
    dialog = await screen.findByRole("alertdialog", { name: "Deactivate this account?" })
    await userEvent.click(within(dialog).getByRole("button", { name: "Deactivate User" }))
    await expect(confirmAction).toHaveBeenCalledOnce()
    await expect(dialog).not.toBeInTheDocument()
  },
}

export const Failure: Story = {
  args: {
    onConfirm: fn(async () => {
      throw new Error("Account has linked approvals and cannot be deactivated.")
    }),
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Deactivate account" }))
    const dialog = await screen.findByRole("alertdialog", { name: "Deactivate this account?" })
    await userEvent.click(within(dialog).getByRole("button", { name: "Deactivate User" }))
    await expect(within(dialog).getByRole("alert")).toHaveTextContent("linked approvals")
  },
}
