import type { Meta, StoryObj } from "@storybook/react"
import { expect, screen, userEvent, within } from "@storybook/test"
import { BellRing, Clock3, Layers3, MailOpen, Warehouse } from "lucide-react"

import { Badge } from "./badge"
import { Button } from "./button"
import { NotificationDrawerContent } from "./notification-drawer"
import { Sheet, SheetClose, SheetTrigger } from "./sheet"

const meta: Meta<typeof NotificationDrawerContent> = {
  title: "UI/NotificationDrawer",
  component: NotificationDrawerContent,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof NotificationDrawerContent>

function NotificationDrawerStory({ rtl }: { rtl: boolean }) {
  const t = (en: string, ar: string) => rtl ? ar : en
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">{t("Open notification", "فتح الإشعار")}</Button>
      </SheetTrigger>
      <NotificationDrawerContent
        icon={BellRing}
        iconClassName="bg-info/10 text-info-foreground ring-info/20"
        eyebrow={t("Notification details", "تفاصيل الإشعار")}
        title={t("Stock threshold reached", "تم بلوغ حد المخزون")}
        description={
          <>
            <span dir="ltr">NTF-2048</span>
            <span aria-hidden>·</span>
            <time>22/07/2026, 10:30</time>
          </>
        }
        status={
          <>
            <Badge variant="outline">{t("Critical", "حرجة")}</Badge>
            <Badge variant="outline">{t("Read", "مقروء")}</Badge>
          </>
        }
        messageLabel={t("Message", "الرسالة")}
        message={t(
          "Cardamom stock is below the replenishment threshold.",
          "مخزون الهيل أقل من حد إعادة التوريد.",
        )}
        contextTitle={t("Notification context", "سياق الإشعار")}
        contextDescription={t(
          "Source, classification, and delivery details.",
          "تفاصيل المصدر والتصنيف والتسليم.",
        )}
        contextItems={[
          { icon: Warehouse, label: t("Source", "المصدر"), value: t("Inventory", "المخزون") },
          { icon: Layers3, label: t("Category", "الفئة"), value: "low_stock_detected" },
          { icon: Clock3, label: t("Time", "الوقت"), value: "22/07/2026, 10:30", mono: true },
          { icon: MailOpen, label: t("Read state", "حالة القراءة"), value: t("Read", "مقروء") },
        ]}
        primaryAction={
          <Button asChild data-notification-cta="primary">
            <a href="#record">{t("Open linked record", "فتح السجل المرتبط")}</a>
          </Button>
        }
        secondaryAction={
          <SheetClose asChild>
            <Button variant="outline" data-notification-cta="dismiss">
              {t("Dismiss", "إزالة")}
            </Button>
          </SheetClose>
        }
      />
    </Sheet>
  )
}

async function assertDrawer(canvasElement: HTMLElement, side: "left" | "right") {
  await userEvent.click(within(canvasElement).getByRole("button"))
  const drawer = await screen.findByRole("dialog")
  await expect(drawer).toHaveAttribute("data-notification-drawer")
  await expect(drawer).toHaveAttribute("data-logical-side", "end")
  await expect(drawer).toHaveAttribute("data-side", side)
  await expect(within(drawer).getAllByRole("heading", { level: 2 }).length).toBeGreaterThanOrEqual(3)

  const footer = drawer.querySelector<HTMLElement>("[data-notification-actions]")!
  const actions = Array.from(footer.querySelectorAll<HTMLElement>("[data-notification-cta]"))
  const footerStyle = getComputedStyle(footer)
  const availableWidth = footer.clientWidth
    - Number.parseFloat(footerStyle.paddingInlineStart)
    - Number.parseFloat(footerStyle.paddingInlineEnd)

  await expect(actions).toHaveLength(2)
  await expect(actions[0].getBoundingClientRect().width).toBeCloseTo(availableWidth, 0)
  await expect(actions[1].getBoundingClientRect().width).toBeCloseTo(availableWidth, 0)
  await expect(actions[1].getBoundingClientRect().top).toBeGreaterThan(actions[0].getBoundingClientRect().bottom)
}

export const Default: Story = {
  render: () => <NotificationDrawerStory rtl={false} />,
  play: async ({ canvasElement }) => assertDrawer(canvasElement, "right"),
}

export const Rtl: Story = {
  globals: { direction: "rtl" },
  render: () => <NotificationDrawerStory rtl />,
  play: async ({ canvasElement }) => assertDrawer(canvasElement, "left"),
}
