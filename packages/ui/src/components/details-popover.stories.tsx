import type { Meta, StoryObj } from "@storybook/react"
import { expect, screen, userEvent, waitFor, within } from "@storybook/test"
import { AlertTriangle, Braces, Clock3, Database, Mail, RefreshCcw, Send } from "lucide-react"

import { Badge } from "./badge"
import { Button } from "./button"
import { DetailCard } from "./card"
import {
  DetailsPopoverGrid,
  DetailsPopoverItem,
  DetailsPopoverSection,
  DetailsPopoverState,
  ViewDetailsPopover,
} from "./details-popover"

const meta: Meta<typeof ViewDetailsPopover> = {
  title: "UI/DetailsPopover",
  component: ViewDetailsPopover,
  tags: ["autodocs", "details-popover-contract"],
  parameters: {
    docs: {
      description: {
        component: "The required record-level View interaction. ViewDetailsPopover composes the official shared Popover trigger, responsive details shell, dismissal, focus restoration, semantic states, RTL support, and the same card language as the Notification Drawer. Use it for read-only inspection; use an explicitly labelled workflow page or Sheet for complex editing.",
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof ViewDetailsPopover>

export const Default: Story = {
  args: {
    title: "Dead-letter details",
    description: "msg_01J8NQ2Y8A",
    closeLabel: "Close details",
  },
  parameters: {
    ar: {
      title: "تفاصيل الرسالة المتعثرة",
      closeLabel: "إغلاق التفاصيل",
    },
  },
  render: (args, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en

    return (
      <div className="flex min-h-96 items-start justify-center p-12">
        <ViewDetailsPopover
            {...args}
            trigger={<Button variant="outline">{t("View message", "عرض الرسالة")}</Button>}
            align={isRtl ? "start" : "end"}
            dir={isRtl ? "rtl" : "ltr"}
          >
            <DetailsPopoverSection className="mt-0" title={t("Delivery overview", "نظرة عامة على التسليم")} icon={Database}>
              <DetailsPopoverGrid>
                <DetailsPopoverItem icon={Send} label={t("Queue name", "اسم قائمة الانتظار")} value="Financial" />
                <DetailsPopoverItem
                  icon={Database}
                  label={t("Processing status", "حالة المعالجة")}
                  value={<Badge variant="warning">{t("Awaiting retry", "بانتظار إعادة المحاولة")}</Badge>}
                />
                <DetailsPopoverItem icon={RefreshCcw} label={t("Retry count", "عدد محاولات الإعادة")} value="3" />
                <DetailsPopoverItem icon={Clock3} label={t("Failure timestamp", "وقت الفشل")} value="2026-07-22 09:14" />
                <DetailsPopoverItem
                  wide
                  icon={AlertTriangle}
                  label={t("Error reason", "سبب الخطأ")}
                  value={t("Finance endpoint timed out", "انتهت مهلة الاتصال بنظام المالية")}
                />
              </DetailsPopoverGrid>
            </DetailsPopoverSection>
            <DetailsPopoverSection
              title={t("Payload summary", "ملخص الحمولة")}
              description={t("Original message body sent to the destination.", "محتوى الرسالة الأصلي المرسل إلى الوجهة.")}
              icon={Braces}
            >
              <DetailCard className="overflow-hidden border-border">
                <pre dir="ltr" className="max-h-40 overflow-auto bg-card p-4 text-left font-mono text-xs leading-relaxed text-card-foreground">
                  {`{\n  "recordId": "INV-1042",\n  "total": 18460\n}`}
                </pre>
              </DetailCard>
            </DetailsPopoverSection>
        </ViewDetailsPopover>
      </div>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const isRtl = document.documentElement.dir === "rtl"
    const triggerName = isRtl ? "عرض الرسالة" : "View message"
    const dialogName = isRtl ? "تفاصيل الرسالة المتعثرة" : "Dead-letter details"
    const closeName = isRtl ? "إغلاق التفاصيل" : "Close details"
    const trigger = canvas.getByRole("button", { name: triggerName })

    await userEvent.click(trigger)
    const dialog = await screen.findByRole("dialog", { name: dialogName })
    await expect(dialog).toHaveAttribute("data-state", "open")
    await waitFor(() => expect(dialog).toBeVisible())
    await expect(dialog).toHaveAttribute("dir", isRtl ? "rtl" : "ltr")
    await expect(within(dialog).getByText(isRtl ? "اسم قائمة الانتظار" : "Queue name")).toBeVisible()
    await expect(within(dialog).getByText("Financial")).toBeVisible()

    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(dialog).not.toBeVisible())
    await waitFor(() => expect(trigger).toHaveFocus())

    await userEvent.click(trigger)
    const reopenedDialog = await screen.findByRole("dialog", { name: dialogName })
    await waitFor(() => expect(reopenedDialog).toBeVisible())
    await userEvent.click(within(reopenedDialog).getByRole("button", { name: closeName }))
    await waitFor(() => expect(reopenedDialog).not.toBeVisible())
    await waitFor(() => expect(trigger).toHaveFocus())
    canvasElement.setAttribute("data-play-complete", "true")
  },
}

export const Rtl: Story = {
  ...Default,
  globals: { direction: "rtl" },
}

export const Loading: Story = {
  args: Default.args,
  render: (args) => (
    <div className="flex min-h-96 items-start justify-center p-12">
      <ViewDetailsPopover {...args} defaultOpen trigger={<Button variant="outline">View message</Button>}>
        <DetailsPopoverState state="loading" title="Loading message details…" />
      </ViewDetailsPopover>
    </div>
  ),
}

export const Error: Story = {
  args: Default.args,
  render: (args) => (
    <div className="flex min-h-96 items-start justify-center p-12">
      <ViewDetailsPopover {...args} defaultOpen trigger={<Button variant="outline">View message</Button>}>
        <DetailsPopoverState
          state="error"
          title="Details could not be loaded"
          description="The service did not respond."
          action={<Button size="sm" variant="outline"><RefreshCcw aria-hidden="true" />Try again</Button>}
        />
      </ViewDetailsPopover>
    </div>
  ),
}

export const Empty: Story = {
  args: Default.args,
  render: (args) => (
    <div className="flex min-h-96 items-start justify-center p-12">
      <ViewDetailsPopover {...args} defaultOpen trigger={<Button variant="outline">View message</Button>}>
        <DetailsPopoverState state="empty" title="No record details" description="This record does not contain additional read-only information." />
      </ViewDetailsPopover>
    </div>
  ),
}

export const LongContent: Story = {
  args: {
    ...Default.args,
    description: "msg_01J8NQ2Y8A_WITH_A_LONG_MACHINE_IDENTIFIER_THAT_MUST_WRAP",
  },
  render: (args) => (
    <div className="flex min-h-[42rem] items-start justify-center p-4 sm:p-12">
      <ViewDetailsPopover {...args} open onOpenChange={() => undefined} trigger={<Button variant="outline">View message</Button>}>
          <DetailsPopoverSection className="mt-0" title="Delivery overview" icon={Database}>
            <DetailsPopoverGrid>
              <DetailsPopoverItem icon={Mail} label="Message ID" value="msg_01J8NQ2Y8A_WITH_A_LONG_IDENTIFIER" valueClassName="font-mono text-xs" />
              <DetailsPopoverItem icon={Send} label="Queue name" value="Financial reconciliation and archival destination" />
              <DetailsPopoverItem wide icon={AlertTriangle} label="Error reason" value="The finance endpoint timed out after multiple delivery attempts. This deliberately long explanation validates wrapping without clipping or widening the viewport." />
            </DetailsPopoverGrid>
          </DetailsPopoverSection>
          <DetailsPopoverSection title="Payload summary" icon={Braces}>
            <DetailCard className="overflow-hidden border-border">
              <pre dir="ltr" className="max-h-56 overflow-auto whitespace-pre-wrap break-words bg-card p-4 text-left font-mono text-xs leading-relaxed text-card-foreground">
                {JSON.stringify({ recordId: "INV-1042", lines: Array.from({ length: 12 }, (_, index) => ({ line: index + 1, quantity: 100 + index })) }, null, 2)}
              </pre>
            </DetailCard>
          </DetailsPopoverSection>
      </ViewDetailsPopover>
    </div>
  ),
}
