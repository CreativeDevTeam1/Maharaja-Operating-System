import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { Popover, PopoverTrigger, PopoverContent, PopoverHeader, PopoverTitle, PopoverDescription } from "./popover"
import { Button } from "./button"
import { Input } from "./input"
import { Label } from "./label"

const meta: Meta<typeof Popover> = {
  title: "UI/Popover",
  component: Popover,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Popover>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">{t("Filter", "تصفية")}</Button>
        </PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>{t("Filter Results", "تصفية النتائج")}</PopoverTitle>
            <PopoverDescription>{t("Narrow down the dispatch queue by branch or priority.", "تضييق قائمة الانتظار حسب الفرع أو الأولوية.")}</PopoverDescription>
          </PopoverHeader>
          <p className="text-sm text-muted-foreground">{t("Filter controls go here.", "أدوات التصفية هنا.")}</p>
        </PopoverContent>
      </Popover>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button")
    await userEvent.click(trigger)
    const popover = await screen.findByRole("dialog")
    await expect(popover).toHaveAttribute("data-state", "open")
  },
}

export const Minimal: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="sm">{t("More info", "مزيد من المعلومات")}</Button>
        </PopoverTrigger>
        <PopoverContent className="w-56">
          <p className="text-sm text-muted-foreground">
            {t(
              "FEFO: First Expired, First Out. Batches with the nearest expiry are dispatched first.",
              "FEFO: الأول انتهاءً، الأول صرفاً. يُصرف أولاً الأقرب تاريخ انتهاء.",
            )}
          </p>
        </PopoverContent>
      </Popover>
    )
  },
}

export const LargeForm: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Popover modal>
        <PopoverTrigger asChild>
          <Button>{t("Create user", "إنشاء مستخدم")}</Button>
        </PopoverTrigger>
        <PopoverContent size="lg" align={isRtl ? "start" : "end"} aria-label={t("Create user", "إنشاء مستخدم")}>
          <PopoverHeader>
            <PopoverTitle>{t("Create user", "إنشاء مستخدم")}</PopoverTitle>
            <PopoverDescription>{t("Add identity details and assign an initial role.", "أضف بيانات الهوية وعيّن دوراً أولياً.")}</PopoverDescription>
          </PopoverHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="popover-story-name">{t("Full name", "الاسم الكامل")}</Label>
              <Input id="popover-story-name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="popover-story-email">{t("Email", "البريد الإلكتروني")}</Label>
              <Input id="popover-story-email" type="email" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline">{t("Cancel", "إلغاء")}</Button>
            <Button>{t("Create user", "إنشاء مستخدم")}</Button>
          </div>
        </PopoverContent>
      </Popover>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const triggerName = document.documentElement.dir === "rtl" ? "إنشاء مستخدم" : "Create user"
    await userEvent.click(canvas.getByRole("button", { name: triggerName }))
    const popover = await screen.findByRole("dialog", { name: triggerName })
    await expect(popover).toHaveAttribute("data-state", "open")
  },
}
