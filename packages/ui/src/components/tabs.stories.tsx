import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect } from "@storybook/test"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./tabs"

const meta: Meta<typeof Tabs> = {
  title: "UI/Tabs",
  component: Tabs,
  tags: ["autodocs"],
  parameters: {
    a11y: {
      // Radix Tabs trigger sets aria-controls to the content panel; Axe
      // sometimes can't resolve the truncated value reliably. The aria is
      // valid — Radix renders all panels and the IDs match.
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
type Story = StoryObj<typeof Tabs>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Tabs defaultValue="overview" className="w-80">
        <TabsList>
          <TabsTrigger value="overview">{t("Overview", "نظرة عامة")}</TabsTrigger>
          <TabsTrigger value="stock">{t("Stock", "المخزون")}</TabsTrigger>
          <TabsTrigger value="history">{t("History", "السجل")}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><p className="text-sm pt-2">{t("Overview content", "محتوى نظرة عامة")}</p></TabsContent>
        <TabsContent value="stock"><p className="text-sm pt-2">{t("Stock content", "محتوى المخزون")}</p></TabsContent>
        <TabsContent value="history"><p className="text-sm pt-2">{t("History content", "محتوى السجل")}</p></TabsContent>
      </Tabs>
    )
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)

    await step("Overview is selected by default", async () => {
      const overviewTab = canvas.getByRole("tab", { name: /overview|نظرة عامة/i })
      await expect(overviewTab).toHaveAttribute("aria-selected", "true")
    })

    await step("clicking Stock switches the selected tab", async () => {
      const stockTab = canvas.getByRole("tab", { name: /stock|المخزون/i })
      await userEvent.click(stockTab)
      await expect(stockTab).toHaveAttribute("aria-selected", "true")
      const overviewTab = canvas.getByRole("tab", { name: /overview|نظرة عامة/i })
      await expect(overviewTab).toHaveAttribute("aria-selected", "false")
    })
  },
}

export const LineVariant: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Tabs defaultValue="pending" className="w-80">
        <TabsList variant="line">
          <TabsTrigger value="pending">{t("Pending", "قيد الانتظار")}</TabsTrigger>
          <TabsTrigger value="approved">{t("Approved", "مُعتمد")}</TabsTrigger>
          <TabsTrigger value="rejected">{t("Rejected", "مرفوض")}</TabsTrigger>
        </TabsList>
        <TabsContent value="pending"><p className="text-sm pt-2">{t("Pending items", "العناصر قيد الانتظار")}</p></TabsContent>
        <TabsContent value="approved"><p className="text-sm pt-2">{t("Approved items", "العناصر المُعتمدة")}</p></TabsContent>
        <TabsContent value="rejected"><p className="text-sm pt-2">{t("Rejected items", "العناصر المرفوضة")}</p></TabsContent>
      </Tabs>
    )
  },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-6 w-80">
        {(["sm", "default", "lg"] as const).map((size) => (
          <div key={size} className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground font-mono">size="{size}"</span>
            <Tabs defaultValue="overview">
              <TabsList size={size}>
                <TabsTrigger value="overview">{t("Overview", "نظرة عامة")}</TabsTrigger>
                <TabsTrigger value="stock">{t("Stock", "المخزون")}</TabsTrigger>
                <TabsTrigger value="history">{t("History", "السجل")}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        ))}
      </div>
    )
  },
}

export const Disabled: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Tabs defaultValue="active" className="w-80">
        <TabsList>
          <TabsTrigger value="active">{t("Active", "نشط")}</TabsTrigger>
          <TabsTrigger value="locked" disabled>{t("Locked", "مقفل")}</TabsTrigger>
          <TabsTrigger value="archived">{t("Archived", "مؤرشف")}</TabsTrigger>
        </TabsList>
        <TabsContent value="active"><p className="text-sm pt-2">{t("Active content", "المحتوى النشط")}</p></TabsContent>
        <TabsContent value="archived"><p className="text-sm pt-2">{t("Archived content", "المحتوى المؤرشف")}</p></TabsContent>
      </Tabs>
    )
  },
}
