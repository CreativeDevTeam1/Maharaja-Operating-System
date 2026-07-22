import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetBody, SheetTitle, SheetDescription, SheetFooter, SheetClose } from "./sheet"
import { Button } from "./button"

const meta: Meta<typeof Sheet> = {
  title: "UI/Sheet",
  component: Sheet,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Sheet>

function expectStackedFullWidthActions(footer: HTMLElement, primary: HTMLElement, secondary: HTMLElement) {
  const footerStyle = getComputedStyle(footer)
  const availableWidth = footer.clientWidth
    - Number.parseFloat(footerStyle.paddingInlineStart)
    - Number.parseFloat(footerStyle.paddingInlineEnd)
  const primaryRect = primary.getBoundingClientRect()
  const secondaryRect = secondary.getBoundingClientRect()

  expect(primaryRect.width).toBeCloseTo(availableWidth, 0)
  expect(secondaryRect.width).toBeCloseTo(availableWidth, 0)
  expect(secondaryRect.top).toBeGreaterThan(primaryRect.bottom)
}

export const Right: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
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
    const isRtl = context.globals.direction === "rtl"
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

export const LogicalStart: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">{isRtl ? "فتح التفاصيل" : "Open details"}</Button>
        </SheetTrigger>
        <SheetContent side="start">
          <SheetHeader>
            <SheetTitle>{isRtl ? "تفاصيل الإشعار" : "Notification details"}</SheetTitle>
            <SheetDescription>
              {isRtl ? "تتبع اللوحة بداية اتجاه القراءة." : "The sheet follows the start of the reading direction."}
            </SheetDescription>
          </SheetHeader>
          <SheetBody>
            <div className="rounded-lg border p-4 text-sm text-muted-foreground">
              {isRtl ? "محتوى الإشعار وسياقه." : "Notification message and context."}
            </div>
          </SheetBody>
          <SheetFooter layout="stacked">
            <Button>{isRtl ? "فتح السجل" : "Open record"}</Button>
            <SheetClose asChild>
              <Button variant="outline">{isRtl ? "إزالة" : "Dismiss"}</Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    )
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"))
    const sheet = await screen.findByRole("dialog")
    await expect(sheet).toHaveAttribute("data-logical-side", "start")
    await expect(sheet).toHaveAttribute("data-side", "left")
    const footer = within(sheet).getByText("Open record").closest("[data-slot='sheet-footer']") as HTMLElement
    expectStackedFullWidthActions(
      footer,
      within(sheet).getByRole("button", { name: "Open record" }),
      within(sheet).getByRole("button", { name: "Dismiss" }),
    )
  },
}

export const LogicalStartRtl: Story = {
  ...LogicalStart,
  globals: { direction: "rtl" },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"))
    const sheet = await screen.findByRole("dialog")
    await expect(sheet).toHaveAttribute("data-logical-side", "start")
    await expect(sheet).toHaveAttribute("data-side", "right")
    const footer = within(sheet).getByText("فتح السجل").closest("[data-slot='sheet-footer']") as HTMLElement
    expectStackedFullWidthActions(
      footer,
      within(sheet).getByRole("button", { name: "فتح السجل" }),
      within(sheet).getByRole("button", { name: "إزالة" }),
    )
  },
}
