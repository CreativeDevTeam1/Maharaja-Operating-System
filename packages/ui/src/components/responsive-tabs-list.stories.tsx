import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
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

export const Default: Story = {
  render: (args, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    const [value, setValue] = React.useState("all")
    const tabs = [
      { value: "all",      label: t("All", "الكل"),                  count: 24 },
      { value: "pending",  label: t("Pending", "في الانتظار"),        count: 5  },
      { value: "approved", label: t("Approved", "تمت الموافقة"),      count: 18 },
      { value: "rejected", label: t("Rejected", "مرفوض"),             count: 1  },
    ]
    return (
      <Tabs value={value} onValueChange={setValue} className="w-full max-w-xl">
        <ResponsiveTabsList tabs={tabs} value={value} onValueChange={setValue} size={args.size} />
        <TabsContent value="all"      className="mt-4 text-sm text-muted-foreground">{t("All records",      "جميع السجلات")}</TabsContent>
        <TabsContent value="pending"  className="mt-4 text-sm text-muted-foreground">{t("Pending records",  "السجلات المعلقة")}</TabsContent>
        <TabsContent value="approved" className="mt-4 text-sm text-muted-foreground">{t("Approved records", "السجلات المعتمدة")}</TabsContent>
        <TabsContent value="rejected" className="mt-4 text-sm text-muted-foreground">{t("Rejected records", "السجلات المرفوضة")}</TabsContent>
      </Tabs>
    )
  },
}

export const AllSizes: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    const tabs = [
      { value: "active",   label: t("Active", "نشط"),       count: 10 },
      { value: "inactive", label: t("Inactive", "غير نشط"), count: 3  },
      { value: "archived", label: t("Archived", "مؤرشف"),   count: 7  },
    ]
    const [smValue,  setSmValue]  = React.useState("active")
    const [mdValue,  setMdValue]  = React.useState("active")
    const [lgValue,  setLgValue]  = React.useState("active")
    return (
      <div className="flex flex-col gap-6 w-full max-w-xl">
        {(["sm", "default", "lg"] as const).map((size) => {
          const [val, setVal] = [
            [smValue,  setSmValue ],
            [mdValue,  setMdValue ],
            [lgValue,  setLgValue ],
          ][["sm", "default", "lg"].indexOf(size)] as [string, (v: string) => void]
          return (
            <div key={size} className="flex flex-col gap-1.5">
              <span className="text-xs text-muted-foreground font-mono">size="{size}"</span>
              <Tabs value={val} onValueChange={setVal}>
                <ResponsiveTabsList tabs={tabs} value={val} onValueChange={setVal} size={size} />
              </Tabs>
            </div>
          )
        })}
      </div>
    )
  },
}
