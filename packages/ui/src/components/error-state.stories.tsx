import type { Meta, StoryObj } from "@storybook/react"
import { ErrorState } from "./error-state"
import { Button } from "./button"

const meta: Meta<typeof ErrorState> = {
  title: "UI/ErrorState",
  component: ErrorState,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof ErrorState>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ErrorState
        title={t("Something went wrong", "حدث خطأ ما")}
        description={t("Unable to load inventory data.", "تعذّر تحميل بيانات المخزون.")}
        onRetry={() => {}}
        retryLabel={t("Try again", "إعادة المحاولة")}
      />
    )
  },
}

export const WithError: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ErrorState
        title={t("Failed to save", "فشل الحفظ")}
        error="Network request failed: 503 Service Unavailable"
        onRetry={() => {}}
        retryLabel={t("Retry", "إعادة المحاولة")}
      />
    )
  },
}

export const WithAction: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ErrorState
        title={t("Access denied", "تم رفض الوصول")}
        description={t("You do not have permission to view this page.", "ليس لديك صلاحية لعرض هذه الصفحة.")}
        action={<Button size="sm" variant="outline">{t("Go back", "العودة")}</Button>}
      />
    )
  },
}
