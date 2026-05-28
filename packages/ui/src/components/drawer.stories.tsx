import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { Drawer, DrawerTrigger, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter, DrawerClose } from "./drawer"
import { Button } from "./button"

const meta: Meta<typeof Drawer> = {
  title: "UI/Drawer",
  component: Drawer,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Drawer>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Drawer>
        <DrawerTrigger asChild>
          <Button variant="outline">{t("Open Drawer", "فتح الدرج")}</Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{t("Record Dispatch", "تسجيل الصرف")}</DrawerTitle>
            <DrawerDescription>{t("Review and confirm the batch quantities before dispatching.", "مراجعة وتأكيد كميات الدفعات قبل الصرف.")}</DrawerDescription>
          </DrawerHeader>
          <div className="p-4 text-sm text-muted-foreground">{t("Dispatch form content goes here.", "محتوى نموذج الصرف هنا.")}</div>
          <DrawerFooter>
            <Button>{t("Confirm Dispatch", "تأكيد الصرف")}</Button>
            <DrawerClose asChild>
              <Button variant="outline">{t("Cancel", "إلغاء")}</Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button")
    await userEvent.click(trigger)
    const drawer = await screen.findByRole("dialog")
    await expect(drawer).toBeInTheDocument()
  },
}
