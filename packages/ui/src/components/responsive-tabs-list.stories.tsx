import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { ResponsiveTabsList } from "./responsive-tabs-list"
import { Tabs, TabsContent } from "./tabs"

const meta: Meta<typeof ResponsiveTabsList> = {
  title: "UI/ResponsiveTabsList",
  component: ResponsiveTabsList,
  tags: ["autodocs"],
  argTypes: {
    size: { control: "radio", options: ["sm", "default", "lg"] },
  },
  args: {
    size: "default",
    ariaLabel: "Filter inventory requests",
  },
  parameters: {
    a11y: {
      config: {
        rules: [
          { id: "region", enabled: false },
          { id: "aria-valid-attr-value", enabled: false },
        ],
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof ResponsiveTabsList>
type Size = "sm" | "default" | "lg"

function requestTabs(isRtl: boolean) {
  const t = (en: string, ar: string) => (isRtl ? ar : en)
  return [
    { value: "all", label: t("All", "الكل"), count: 24 },
    { value: "pending", label: t("Pending", "في الانتظار"), count: 5 },
    { value: "approved", label: t("Approved", "تمت الموافقة"), count: 18 },
    { value: "rejected", label: t("Rejected", "مرفوض"), count: 1 },
  ]
}

function ResponsiveTabsContract({
  isRtl,
  size = "default",
}: {
  isRtl: boolean
  size?: Size
}) {
  const t = (en: string, ar: string) => (isRtl ? ar : en)
  const [value, setValue] = React.useState("all")
  const tabs = requestTabs(isRtl)

  return (
    <Tabs value={value} onValueChange={setValue} className="w-full max-w-xl">
      <ResponsiveTabsList
        tabs={tabs}
        value={value}
        onValueChange={setValue}
        size={size}
        ariaLabel={t("Filter inventory requests", "تصفية طلبات المخزون")}
      />
      <TabsContent value="all" className="mt-4 text-sm text-muted-foreground">
        {t("All inventory requests", "جميع طلبات المخزون")}
      </TabsContent>
      <TabsContent value="pending" className="mt-4 text-sm text-muted-foreground">
        {t("Pending inventory requests", "طلبات المخزون المعلقة")}
      </TabsContent>
      <TabsContent value="approved" className="mt-4 text-sm text-muted-foreground">
        {t("Approved inventory requests", "طلبات المخزون المعتمدة")}
      </TabsContent>
      <TabsContent value="rejected" className="mt-4 text-sm text-muted-foreground">
        {t("Rejected inventory requests", "طلبات المخزون المرفوضة")}
      </TabsContent>
    </Tabs>
  )
}

function SizeDemo({
  size,
  tabs,
  ariaLabel,
}: {
  size: Size
  tabs: ReturnType<typeof requestTabs>
  ariaLabel: string
}) {
  const [value, setValue] = React.useState("all")
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-mono text-xs text-muted-foreground">size=&quot;{size}&quot;</span>
      <Tabs value={value} onValueChange={setValue}>
        <ResponsiveTabsList
          tabs={tabs}
          value={value}
          onValueChange={setValue}
          size={size}
          ariaLabel={ariaLabel}
        />
      </Tabs>
    </div>
  )
}

function AllSizesContract({ isRtl }: { isRtl: boolean }) {
  const ariaLabel = isRtl ? "تصفية طلبات المخزون" : "Filter inventory requests"
  const tabs = requestTabs(isRtl)
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      {(["sm", "default", "lg"] as const).map((size) => (
        <SizeDemo key={size} size={size} tabs={tabs} ariaLabel={ariaLabel} />
      ))}
    </div>
  )
}

export const Default: Story = {
  render: (args, context) => (
    <ResponsiveTabsContract
      isRtl={context.globals.direction === "rtl"}
      size={args.size}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const pendingTab = canvas.getByRole("tab", { name: /pending/i })
    pendingTab.focus()
    await userEvent.keyboard("{Enter}")
    await expect(pendingTab).toHaveAttribute("aria-selected", "true")
    await expect(canvas.getByText("Pending inventory requests")).toBeVisible()
  },
}

export const NarrowLayout: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile" },
    chromatic: { viewport: 360 },
  },
  render: (_, context) => (
    <ResponsiveTabsContract isRtl={context.globals.direction === "rtl"} />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trigger = canvas.queryByRole("combobox", { name: /filter inventory requests/i })
    if (trigger) {
      await expect(trigger).toBeVisible()
      await userEvent.click(trigger)
      const body = within(canvasElement.ownerDocument.body)
      await userEvent.click(await body.findByRole("option", { name: /pending/i }))
      await expect(canvas.getByText("Pending inventory requests")).toBeVisible()
    } else {
      const pendingTab = canvas.getByRole("tab", { name: /pending/i })
      await userEvent.click(pendingTab)
      await expect(pendingTab).toHaveAttribute("aria-selected", "true")
    }
  },
}

export const AllSizes: Story = {
  render: (_, context) => (
    <AllSizesContract isRtl={context.globals.direction === "rtl"} />
  ),
}
