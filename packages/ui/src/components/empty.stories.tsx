import type { Meta, StoryObj } from "@storybook/react"
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia } from "./empty"
import { Button } from "./button"
import { InboxIcon } from "lucide-react"

const meta: Meta<typeof Empty> = {
  title: "UI/Empty",
  component: Empty,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Empty>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Empty className="w-full max-w-[480px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <InboxIcon />
          </EmptyMedia>
          <EmptyTitle>{t("No items found", "لا توجد عناصر")}</EmptyTitle>
          <EmptyDescription>{t("There are no records matching your filters.", "لا توجد سجلات تطابق الفلاتر المحددة.")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  },
}

export const WithAction: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Empty className="w-full max-w-[480px]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <InboxIcon />
          </EmptyMedia>
          <EmptyTitle>{t("No dispatches yet", "لا توجد إرساليات")}</EmptyTitle>
          <EmptyDescription>{t("Create your first dispatch to get started.", "أنشئ إرساليتك الأولى للبدء.")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button size="sm">{t("New dispatch", "إرسالية جديدة")}</Button>
        </EmptyContent>
      </Empty>
    )
  },
}
