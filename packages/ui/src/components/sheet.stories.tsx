import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter, SheetClose } from "./sheet"
import { Button } from "./button"

const meta: Meta<typeof Sheet> = {
  title: "UI/Sheet",
  component: Sheet,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Sheet>

export const Right: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">{t("Open Sheet", "فتح اللوحة الجانبية")}</Button>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{t("Dispatch Details", "تفاصيل الصرف")}</SheetTitle>
            <SheetDescription>{t("Review batch selection and confirm dispatch.", "مراجعة تحديد الدفعة وتأكيد الصرف.")}</SheetDescription>
          </SheetHeader>
          <div className="p-4 text-sm text-muted-foreground">{t("Sheet body content goes here.", "محتوى اللوحة هنا.")}</div>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="outline">{t("Cancel", "إلغاء")}</Button>
            </SheetClose>
            <Button>{t("Confirm Dispatch", "تأكيد الصرف")}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button")
    await userEvent.click(trigger)
    const sheet = await screen.findByRole("dialog")
    await expect(sheet).toHaveAttribute("data-state", "open")
  },
}

export const Left: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">{t("Open Left", "فتح من اليسار")}</Button>
        </SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>{t("Navigation", "التنقل")}</SheetTitle>
          </SheetHeader>
          <div className="p-4 text-sm">{t("Nav links here.", "روابط التنقل هنا.")}</div>
        </SheetContent>
      </Sheet>
    )
  },
}
