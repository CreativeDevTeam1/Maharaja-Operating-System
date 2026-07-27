import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, screen, userEvent, waitFor, within } from "@storybook/test"
import { EyeIcon, PackageIcon } from "lucide-react"

import {
  DetailsDialogGrid,
  DetailsDialogItem,
  DetailsDialogSection,
  DetailsDialogState,
  ViewDetailsDialog,
} from "./details-dialog"
import { Button } from "./button"

const meta: Meta<typeof ViewDetailsDialog> = {
  title: "UI/ViewDetailsDialog",
  component: ViewDetailsDialog,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "Platform-level record View interaction, built on the shared Dialog. Opens centered, " +
          "traps focus, blocks the background, and closes via the close button, Escape, or an " +
          "outside press. Record fields go in DetailsDialogGrid / DetailsDialogSection.",
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof ViewDetailsDialog>

const copy = {
  ltr: { view: "View details", title: "Dead-letter details", close: "Close details" },
  rtl: { view: "عرض التفاصيل", title: "تفاصيل الرسالة المتعثرة", close: "إغلاق التفاصيل" },
} as const

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = copy[isRtl ? "rtl" : "ltr"]
    return (
      <ViewDetailsDialog
        trigger={
          <Button variant="outline" size="sm">
            <EyeIcon className="size-4" aria-hidden="true" />
            {t.view}
          </Button>
        }
        title={t.title}
        description="dlq-9f2c41a8-77b0-4d3e-91aa-0c5b2e77d101"
        closeLabel={t.close}
      >
        <DetailsDialogGrid>
          <DetailsDialogItem label={isRtl ? "اسم قائمة الانتظار" : "Queue name"} value="Financial" />
          <DetailsDialogItem label={isRtl ? "المحاولات" : "Attempts"} value="3" valueClassName="font-mono tabular-nums" />
          <DetailsDialogItem wide label={isRtl ? "الخطأ" : "Error"} value="Upstream timeout after 30s" />
        </DetailsDialogGrid>
        <DetailsDialogSection icon={PackageIcon} title={isRtl ? "الحمولة" : "Payload"}>
          <DetailsDialogGrid>
            <DetailsDialogItem label="SKU" value="SKU-0001" />
            <DetailsDialogItem label={isRtl ? "الكمية" : "Quantity"} value="1,250 g" valueClassName="font-mono tabular-nums" />
          </DetailsDialogGrid>
        </DetailsDialogSection>
      </ViewDetailsDialog>
    )
  },
  play: async ({ canvasElement, globals }) => {
    const t = copy[globals.direction === "rtl" ? "rtl" : "ltr"]
    const canvas = within(canvasElement)

    const trigger = canvas.getByRole("button", { name: t.view })
    await expect(trigger).toHaveAttribute("data-view-details-trigger", "")
    await userEvent.click(trigger)

    // Semantic modal markup with an accessible name.
    const dialog = await screen.findByRole("dialog", { name: t.title })
    await expect(dialog).toHaveAttribute("data-view-details-dialog", "")

    // Escape dismisses and focus returns to the trigger. The exit animation
    // keeps the node mounted briefly, so wait it out rather than asserting now.
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await expect(trigger).toHaveFocus()

    canvasElement.setAttribute("data-play-complete", "true")
  },
}

export const WithFooter: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = copy[isRtl ? "rtl" : "ltr"]
    return (
      <ViewDetailsDialog
        trigger={<Button variant="outline" size="sm">{t.view}</Button>}
        title={t.title}
        closeLabel={t.close}
        footer={
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline">{isRtl ? "تنزيل" : "Download"}</Button>
            <Button size="sm">{isRtl ? "إعادة المحاولة" : "Retry"}</Button>
          </div>
        }
      >
        <DetailsDialogGrid>
          <DetailsDialogItem label={isRtl ? "الحالة" : "Status"} value={isRtl ? "متعثرة" : "Dead-lettered"} />
          <DetailsDialogItem label={isRtl ? "آخر تحديث" : "Last update"} value="2026-07-24 09:12" />
        </DetailsDialogGrid>
      </ViewDetailsDialog>
    )
  },
}

/** Async states render inside the open modal, not as page-level feedback. */
function OpenState({
  isRtl,
  children,
}: {
  isRtl: boolean
  children: React.ReactNode
}) {
  const t = copy[isRtl ? "rtl" : "ltr"]
  return (
    <ViewDetailsDialog
      defaultOpen
      trigger={<Button variant="outline" size="sm">{t.view}</Button>}
      title={t.title}
      closeLabel={t.close}
    >
      {children}
    </ViewDetailsDialog>
  )
}

export const Loading: Story = {
  render: (_, context) => (
    <OpenState isRtl={context.globals.direction === "rtl"}>
      <DetailsDialogState
        state="loading"
        title={context.globals.direction === "rtl" ? "جارٍ تحميل تفاصيل الرسالة" : "Loading message details"}
      />
    </OpenState>
  ),
}

export const ErrorState: Story = {
  name: "Error",
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <OpenState isRtl={isRtl}>
        <DetailsDialogState
          state="error"
          title={isRtl ? "تعذر تحميل التفاصيل" : "Details could not be loaded"}
          description={isRtl ? "حاول مرة أخرى." : "The request failed. Try again."}
          action={<Button size="sm" variant="outline">{isRtl ? "حاول مرة أخرى" : "Try again"}</Button>}
        />
      </OpenState>
    )
  },
}

export const Empty: Story = {
  render: (_, context) => (
    <OpenState isRtl={context.globals.direction === "rtl"}>
      <DetailsDialogState
        state="empty"
        title={context.globals.direction === "rtl" ? "لا توجد تفاصيل للسجل" : "No record details"}
      />
    </OpenState>
  ),
}

/** Long payloads scroll inside the body; the modal never grows the document. */
export const LongContent: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <OpenState isRtl={isRtl}>
        <DetailsDialogGrid>
          {Array.from({ length: 24 }, (_, index) => (
            <DetailsDialogItem
              key={index}
              label={`${isRtl ? "الحقل" : "Field"} ${index + 1}`}
              value={`${isRtl ? "قيمة" : "Value"} ${index + 1}`}
            />
          ))}
        </DetailsDialogGrid>
      </OpenState>
    )
  },
}

export const States: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <div className="flex w-96 flex-col gap-4">
        <DetailsDialogState state="loading" title={isRtl ? "جارٍ التحميل…" : "Loading…"} />
        <DetailsDialogState state="empty" title={isRtl ? "لا توجد تفاصيل" : "No details"} />
        <DetailsDialogState
          state="error"
          title={isRtl ? "تعذر التحميل" : "Could not load"}
          description={isRtl ? "حاول مرة أخرى." : "Try again."}
          action={<Button size="sm" variant="outline">{isRtl ? "إعادة المحاولة" : "Retry"}</Button>}
        />
      </div>
    )
  },
}
