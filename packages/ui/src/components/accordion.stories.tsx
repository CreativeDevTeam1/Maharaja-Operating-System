import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect } from "@storybook/test"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "./accordion"

const meta: Meta<typeof Accordion> = {
  title: "UI/Accordion",
  component: Accordion,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Accordion>

export const Single: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Accordion type="single" collapsible className="w-80">
        <AccordionItem value="item-1">
          <AccordionTrigger>{t("What is Maharaja OS?", "ما هو نظام مهراجا؟")}</AccordionTrigger>
          <AccordionContent>{t("An integrated operating system for restaurant chains.", "نظام تشغيل متكامل لسلاسل المطاعم.")}</AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>{t("How does inventory work?", "كيف يعمل المخزون؟")}</AccordionTrigger>
          <AccordionContent>{t("Inventory is tracked via FEFO batch management.", "يُتتبع المخزون عبر إدارة الدفعات بنظام FEFO.")}</AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-3">
          <AccordionTrigger>{t("Who can approve adjustments?", "من يمكنه اعتماد التسويات؟")}</AccordionTrigger>
          <AccordionContent>{t("Only the General Manager role can approve inventory adjustments.", "فقط دور المدير العام يمكنه اعتماد تسويات المخزون.")}</AccordionContent>
        </AccordionItem>
      </Accordion>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const triggers = canvas.getAllByRole("button")
    await expect(triggers[0]).toHaveAttribute("aria-expanded", "false")
    await userEvent.click(triggers[0])
    await expect(triggers[0]).toHaveAttribute("aria-expanded", "true")
  },
}

export const Multiple: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Accordion type="multiple" className="w-80">
        <AccordionItem value="item-1">
          <AccordionTrigger>{t("Section One", "القسم الأول")}</AccordionTrigger>
          <AccordionContent>{t("Content for section one.", "محتوى القسم الأول.")}</AccordionContent>
        </AccordionItem>
        <AccordionItem value="item-2">
          <AccordionTrigger>{t("Section Two", "القسم الثاني")}</AccordionTrigger>
          <AccordionContent>{t("Content for section two.", "محتوى القسم الثاني.")}</AccordionContent>
        </AccordionItem>
      </Accordion>
    )
  },
}
