import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent,
  AlertDialogHeader, AlertDialogTitle, AlertDialogDescription,
  AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
  AlertDialogMedia,
} from "./alert-dialog"
import { Button } from "./button"
import { Separator } from "./separator"
import { TrashIcon } from "lucide-react"

const meta: Meta<typeof AlertDialog> = {
  title: "UI/AlertDialog",
  component: AlertDialog,
  tags: ["autodocs"],
  parameters: {
    a11y: {
      // Radix AlertDialog Trigger sets aria-controls to the portaled content ID.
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
type Story = StoryObj<typeof AlertDialog>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive">{t("Delete Record", "حذف السجل")}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex flex-col gap-1">
              <AlertDialogTitle>{t("Are you absolutely sure?", "هل أنت متأكد تماماً؟")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t(
                  "This will permanently delete this inventory adjustment record. This action cannot be undone.",
                  "سيؤدي هذا إلى حذف سجل تسوية المخزون هذا نهائياً. لا يمكن التراجع عن هذا الإجراء.",
                )}
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <Separator />
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel", "إلغاء")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive">{t("Delete", "حذف")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button")
    await userEvent.click(trigger)
    const dialog = await screen.findByRole("alertdialog")
    await expect(dialog).toHaveAttribute("data-state", "open")
  },
}

export const WithMedia: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline">{t("Delete with icon", "حذف مع أيقونة")}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="size-10 rounded-lg"><TrashIcon className="size-5" /></AlertDialogMedia>
            <div className="flex flex-col gap-1">
              <AlertDialogTitle>{t("Delete Dispatch Record", "حذف سجل الصرف")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t(
                  "This dispatch record will be permanently removed.",
                  "سيُحذف سجل الصرف هذا بشكل نهائي.",
                )}
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <Separator />
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel", "إلغاء")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive">{t("Delete", "حذف")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  },
}

export const SmallSize: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm">{t("Remove item", "إزالة الصنف")}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <div className="flex flex-col gap-1">
              <AlertDialogTitle>{t("Remove this item?", "إزالة هذا الصنف؟")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("This item will be removed from the list.", "سيُزال هذا الصنف من القائمة.")}
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <Separator />
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel", "إلغاء")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive">{t("Remove", "إزالة")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  },
}

export const SmallSizeWithMedia: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size="sm">{t("Remove item", "إزالة الصنف")}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent size="sm">
          <AlertDialogHeader className="flex-col items-center text-center">
            <AlertDialogMedia className="size-10 rounded-lg bg-destructive/10">
              <TrashIcon className="size-5 text-destructive" />
            </AlertDialogMedia>
            <div className="flex flex-col gap-1">
              <AlertDialogTitle>{t("Remove this item?", "إزالة هذا الصنف؟")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("This item will be removed from the list.", "سيُزال هذا الصنف من القائمة.")}
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>
          <Separator />
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel", "إلغاء")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive">{t("Remove", "إزالة")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  },
}
