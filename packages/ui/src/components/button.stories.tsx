import type { Meta, StoryObj } from "@storybook/react"
import * as React from "react"
import { within, userEvent, expect, fn } from "@storybook/test"
import { Button, IconButton } from "./button"
import {
  DetailsDialogGrid,
  DetailsDialogItem,
  ViewDetailsDialog,
} from "./details-dialog"
import { ArrowRightIcon, PackageCheckIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { TooltipProvider } from "./tooltip"

const meta: Meta<typeof Button> = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  decorators: [(Story) => <TooltipProvider><Story /></TooltipProvider>],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "outline", "secondary", "ghost", "destructive", "link"],
    },
    size: {
      control: "select",
      options: ["xs", "sm", "default", "lg", "icon", "icon-xs", "icon-sm", "icon-lg", "icon-table"],
    },
    disabled: { control: "boolean" },
    loading: { control: "boolean" },
    children: { control: "text" },
    loadingText: { control: "text" },
  },
  args: {
    children: "Button",
    variant: "default",
    size: "default",
    disabled: false,
    loading: false,
  },
}

export default meta
type Story = StoryObj<typeof Button>

export const Default: Story = {
  args: { children: "Button", onClick: fn() },
  parameters: { ar: { children: "زر" } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole("button")
    await userEvent.click(button)
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}

export const Outline: Story = {
  args: { variant: "outline", children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Secondary: Story = {
  args: { variant: "secondary", children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Ghost: Story = {
  args: { variant: "ghost", children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Destructive: Story = {
  args: { variant: "destructive", children: "حذف" },
  parameters: { ar: { children: "حذف" } },
}

export const Link: Story = {
  args: { variant: "link", children: "Button" },
  parameters: { ar: { children: "رابط" } },
}

export const Disabled: Story = {
  args: { disabled: true, children: "Button" },
  parameters: { ar: { children: "زر" } },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <div className="flex items-center gap-3">
        <Button size="xs">{isRtl ? "صغير جداً" : "Extra Small"}</Button>
        <Button size="sm">{isRtl ? "صغير" : "Small"}</Button>
        <Button size="default">{isRtl ? "عادي" : "Default"}</Button>
        <Button size="lg">{isRtl ? "كبير" : "Large"}</Button>
      </div>
    )
  },
}

export const Loading: Story = {
  args: { loading: true, loadingText: "Saving…", onClick: fn() },
  parameters: { ar: { loadingText: "جارٍ الحفظ…" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole("button")
    await expect(button).toHaveAttribute("aria-busy", "true")
    await expect(button).toBeDisabled()
  },
}

export const LoadingNoText: Story = {
  args: { loading: true, children: "Dispatch" },
  parameters: { ar: { children: "صرف" } },
}

export const LoadingVariants: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-wrap gap-3">
        <Button loading>{t("Default", "افتراضي")}</Button>
        <Button loading variant="outline">{t("Outline", "محدد")}</Button>
        <Button loading variant="destructive">{t("Destructive", "حذف")}</Button>
      </div>
    )
  },
}

export const AllVariants: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-wrap gap-3">
        <Button variant="default">{t("Default", "افتراضي")}</Button>
        <Button variant="outline">{t("Outline", "محدد")}</Button>
        <Button variant="secondary">{t("Secondary", "ثانوي")}</Button>
        <Button variant="ghost">{t("Ghost", "شفاف")}</Button>
        <Button variant="destructive">{t("Destructive", "حذف")}</Button>
        <Button variant="link">{t("Link", "رابط")}</Button>
      </div>
    )
  },
}

const variants = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const
const sizes = ["xs", "sm", "default", "lg", "icon", "icon-xs", "icon-sm", "icon-lg", "icon-table"] as const
const safeFormSubmit = fn()
const explicitFormSubmit = fn()

export const VariantSizeStateMatrix: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const label = isRtl ? "اعتماد حركة المخزون" : "Approve stock movement"
    return (
      <div className="max-w-full space-y-8 overflow-x-auto pb-2">
        {(["ready", "loading", "disabled"] as const).map((state) => (
          <section key={state} aria-labelledby={`button-state-${state}`} className="min-w-max space-y-3">
            <h2 id={`button-state-${state}`} className="text-sm font-semibold capitalize">
              {state}
            </h2>
            <div className="grid grid-cols-[7rem_repeat(9,minmax(3rem,auto))] items-center gap-2">
              <span className="text-xs text-muted-foreground">Variant / size</span>
              {sizes.map((size) => (
                <span key={size} className="text-center font-mono text-[10px] text-muted-foreground">{size}</span>
              ))}
              {variants.map((variant) => (
                <React.Fragment key={`${state}-${variant}`}>
                  <span className="font-mono text-xs">{variant}</span>
                  {sizes.map((size) => {
                    const iconOnly = size.startsWith("icon")
                    return (
                      <Button
                        key={`${state}-${variant}-${size}`}
                        variant={variant}
                        size={size}
                        loading={state === "loading"}
                        disabled={state === "disabled"}
                        loadingLabel={isRtl ? "جارٍ اعتماد حركة المخزون" : "Approving stock movement"}
                        aria-label={iconOnly ? label : undefined}
                      >
                        {iconOnly ? <PackageCheckIcon /> : label}
                      </Button>
                    )
                  })}
                </React.Fragment>
              ))}
            </div>
          </section>
        ))}
      </div>
    )
  },
}

export const LeadingAndTrailingIcons: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <div className="flex flex-wrap gap-3">
        <Button>
          <PackageCheckIcon data-icon="inline-start" />
          {isRtl ? "تأكيد الاستلام" : "Confirm receipt"}
        </Button>
        <ViewDetailsDialog
          trigger={(
            <Button variant="outline">
              {isRtl ? "عرض حركة المخزون" : "View stock movement"}
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          )}
          title={isRtl ? "تفاصيل حركة المخزون" : "Stock movement details"}
          description="MOV-1042"
          closeLabel={isRtl ? "إغلاق التفاصيل" : "Close details"}
          dir={isRtl ? "rtl" : "ltr"}
        >
          <DetailsDialogGrid>
            <DetailsDialogItem label={isRtl ? "المرجع" : "Reference"} value="MOV-1042" />
            <DetailsDialogItem label={isRtl ? "الحالة" : "Status"} value={isRtl ? "مكتمل" : "Complete"} />
          </DetailsDialogGrid>
        </ViewDetailsDialog>
        <ViewDetailsDialog
          trigger={(
            <Button size="icon" variant="outline" aria-label={isRtl ? "عرض التفاصيل" : "View details"}>
              <ArrowRightIcon />
            </Button>
          )}
          title={isRtl ? "تفاصيل السجل" : "Record details"}
          description="REC-1042"
          closeLabel={isRtl ? "إغلاق التفاصيل" : "Close details"}
          dir={isRtl ? "rtl" : "ltr"}
        >
          <DetailsDialogGrid>
            <DetailsDialogItem label={isRtl ? "المرجع" : "Reference"} value="REC-1042" />
            <DetailsDialogItem label={isRtl ? "الحالة" : "Status"} value={isRtl ? "جاهز" : "Ready"} />
          </DetailsDialogGrid>
        </ViewDetailsDialog>
      </div>
    )
  },
}

export const AccessibleIconButtons: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex items-center gap-3">
        <IconButton label={t("Edit record", "تعديل السجل")}>
          <PencilIcon />
        </IconButton>
        <IconButton label={t("Delete record", "حذف السجل")} variant="destructive" disabled>
          <Trash2Icon />
        </IconButton>
        <IconButton label={t("Saving record", "جارٍ حفظ السجل")} loading>
          <PackageCheckIcon />
        </IconButton>
      </div>
    )
  },
}

export const LongArabicLabel: Story = {
  globals: { direction: "rtl" },
  render: () => (
    <div className="w-[min(100%,22rem)]">
      <Button className="h-auto min-h-9 w-full whitespace-normal py-2 text-wrap">
        اعتماد طلب صرف مكونات أمر الإنتاج بعد التحقق من الكمية المتاحة وتاريخ انتهاء الدفعة
      </Button>
    </div>
  ),
}

export const SafeFormDefault: Story = {
  render: () => (
    <form onSubmit={safeFormSubmit}>
      <Button>Review goods receipt</Button>
    </form>
  ),
  play: async ({ canvasElement }) => {
    safeFormSubmit.mockClear()
    const button = within(canvasElement).getByRole("button")
    await expect(button).toHaveAttribute("type", "button")
    await userEvent.click(button)
    await expect(safeFormSubmit).not.toHaveBeenCalled()
  },
}

export const ExplicitSubmit: Story = {
  render: () => (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        explicitFormSubmit(event)
      }}
    >
      <Button type="submit">Save goods receipt</Button>
    </form>
  ),
  play: async ({ canvasElement }) => {
    explicitFormSubmit.mockClear()
    await userEvent.click(within(canvasElement).getByRole("button"))
    await expect(explicitFormSubmit).toHaveBeenCalledOnce()
  },
}

export const AsChildLink: Story = {
  render: (args) => (
    <Button asChild variant="link" onClick={args.onClick}>
      <a href="#stock-movement">Open stock movement</a>
    </Button>
  ),
  args: { onClick: fn() },
  play: async ({ canvasElement, args }) => {
    const link = within(canvasElement).getByRole("link", { name: "Open stock movement" })
    await userEvent.click(link)
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}

export const AsChildDisabled: Story = {
  render: (args) => (
    <Button asChild disabled onClick={args.onClick}>
      <a href="#dispatch">Dispatch stock</a>
    </Button>
  ),
  args: { onClick: fn() },
  play: async ({ canvasElement, args }) => {
    const link = within(canvasElement).getByRole("link", { name: "Dispatch stock" })
    await expect(link).toHaveAttribute("aria-disabled", "true")
    await expect(link).toHaveAttribute("tabindex", "-1")
    link.click()
    await expect(args.onClick).not.toHaveBeenCalled()
  },
}

export const KeyboardFocusVisible: Story = {
  render: () => (
    <div className="flex gap-3">
      <Button variant="outline">Previous control</Button>
      <Button>Approve request</Button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole("button")
    await userEvent.tab()
    await expect(buttons[0]).toHaveFocus()
    await userEvent.tab()
    await expect(buttons[1]).toHaveFocus()
  },
}
