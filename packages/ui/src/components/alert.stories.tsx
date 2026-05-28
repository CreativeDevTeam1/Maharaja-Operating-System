import type { Meta, StoryObj } from "@storybook/react"
import { Alert, AlertTitle, AlertDescription, AlertAction } from "./alert"
import { Button } from "./button"
import { InfoIcon, AlertTriangleIcon } from "lucide-react"

const meta: Meta<typeof Alert> = {
  title: "UI/Alert",
  component: Alert,
  tags: ["autodocs"],
  argTypes: {
    variant: { control: "select", options: ["default", "destructive"] },
  },
  args: { variant: "default" },
}

export default meta
type Story = StoryObj<typeof Alert>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Alert>
        <InfoIcon />
        <AlertTitle>{t("Heads up", "انتبه")}</AlertTitle>
        <AlertDescription>{t("Your stock for Chicken Breast is running low.", "مخزون صدر الدجاج يقترب من نفاده.")}</AlertDescription>
      </Alert>
    )
  },
}

export const Destructive: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Alert variant="destructive">
        <AlertTriangleIcon />
        <AlertTitle>{t("Stock critical", "مخزون حرج")}</AlertTitle>
        <AlertDescription>{t("Tomato Paste has fallen below minimum threshold.", "معجون الطماطم انخفض عن الحد الأدنى.")}</AlertDescription>
      </Alert>
    )
  },
}

export const WithAction: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Alert>
        <InfoIcon />
        <AlertTitle>{t("Update available", "تحديث متاح")}</AlertTitle>
        <AlertDescription>{t("A new version of the price list is ready.", "نسخة جديدة من قائمة الأسعار جاهزة.")}</AlertDescription>
        <AlertAction>
          <Button size="xs" variant="outline">{t("Review", "مراجعة")}</Button>
        </AlertAction>
      </Alert>
    )
  },
}
