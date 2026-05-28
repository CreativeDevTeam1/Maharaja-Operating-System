import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen, waitForElementToBeRemoved } from "@storybook/test"
import {
  Dialog, DialogTrigger, DialogContent,
  DialogHeader, DialogTitle, DialogDescription,
  DialogFooter, DialogAction, DialogCancel,
  DialogMedia,
} from "./dialog"
import { Button } from "./button"
import { Separator } from "./separator"
import { CheckCircleIcon } from "lucide-react"

const meta: Meta<typeof Dialog> = {
  title: "UI/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  parameters: {
    a11y: {
      // Radix Dialog Trigger sets aria-controls to the portaled content ID.
      // When the dialog is closed the content isn't in the DOM, so Axe flags
      // a false positive on aria-valid-attr-value. The aria resolves correctly
      // when the user opens the dialog.
      config: {
        rules: [
          { id: "region", enabled: false },
          { id: "aria-valid-attr-value", enabled: false },
        ],
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof Dialog>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">{t("Open Dialog", "فتح النافذة")}</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <div className="flex flex-col gap-1">
              <DialogTitle>{t("Confirm Dispatch", "تأكيد الصرف")}</DialogTitle>
              <DialogDescription>
                {t(
                  "You are about to dispatch 24 units of Chicken Breast to Branch A. This action cannot be undone.",
                  "أنت على وشك صرف ٢٤ وحدة من صدر الدجاج إلى الفرع أ. لا يمكن التراجع عن هذا الإجراء.",
                )}
              </DialogDescription>
            </div>
          </DialogHeader>
          <Separator />
          <DialogFooter>
            <DialogCancel>{t("Cancel", "إلغاء")}</DialogCancel>
            <DialogAction>{t("Confirm Dispatch", "تأكيد الصرف")}</DialogAction>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)

    await step("opens on trigger click", async () => {
      const trigger = canvas.getByRole("button")
      await userEvent.click(trigger)
      const dialog = await screen.findByRole("dialog")
      await expect(dialog).toHaveAttribute("data-state", "open")
    })

    await step("closes on cancel", async () => {
      const cancelBtn = screen.getByRole("button", { name: /cancel|إلغاء/i })
      await userEvent.click(cancelBtn)
      await waitForElementToBeRemoved(() => screen.queryByRole("dialog"))
    })
  },
}

export const WithMedia: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">{t("Confirm with icon", "تأكيد مع أيقونة")}</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogMedia className="size-10 rounded-lg">
              <CheckCircleIcon className="size-5" />
            </DialogMedia>
            <div className="flex flex-col gap-1">
              <DialogTitle>{t("Confirm Goods Receipt", "تأكيد استلام البضاعة")}</DialogTitle>
              <DialogDescription>
                {t(
                  "This goods receipt will be saved and stock levels updated accordingly.",
                  "سيتم حفظ استلام البضاعة هذا وتحديث مستويات المخزون وفقاً لذلك.",
                )}
              </DialogDescription>
            </div>
          </DialogHeader>
          <Separator />
          <DialogFooter>
            <DialogCancel>{t("Cancel", "إلغاء")}</DialogCancel>
            <DialogAction>{t("Confirm", "تأكيد")}</DialogAction>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

export const SmallSize: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">{t("Submit item", "إرسال الصنف")}</Button>
        </DialogTrigger>
        <DialogContent size="sm">
          <DialogHeader>
            <div className="flex flex-col gap-1">
              <DialogTitle>{t("Submit this item?", "إرسال هذا الصنف؟")}</DialogTitle>
              <DialogDescription>
                {t("This item will be submitted for approval.", "سيُرسل هذا الصنف للموافقة.")}
              </DialogDescription>
            </div>
          </DialogHeader>
          <Separator />
          <DialogFooter>
            <DialogCancel>{t("Cancel", "إلغاء")}</DialogCancel>
            <DialogAction>{t("Submit", "إرسال")}</DialogAction>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

export const SmallSizeWithMedia: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">{t("Submit item", "إرسال الصنف")}</Button>
        </DialogTrigger>
        <DialogContent size="sm">
          <DialogHeader className="flex-col items-center text-center">
            <DialogMedia className="size-10 rounded-lg">
              <CheckCircleIcon className="size-5" />
            </DialogMedia>
            <div className="flex flex-col gap-1">
              <DialogTitle>{t("Submit this item?", "إرسال هذا الصنف؟")}</DialogTitle>
              <DialogDescription>
                {t("This item will be submitted for approval.", "سيُرسل هذا الصنف للموافقة.")}
              </DialogDescription>
            </div>
          </DialogHeader>
          <Separator />
          <DialogFooter>
            <DialogCancel>{t("Cancel", "إلغاء")}</DialogCancel>
            <DialogAction>{t("Submit", "إرسال")}</DialogAction>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}
