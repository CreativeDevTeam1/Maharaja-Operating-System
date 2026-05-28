import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect } from "@storybook/test"
import { RadioGroup, RadioGroupItem } from "./radio-group"
import { Label } from "./label"

const meta: Meta<typeof RadioGroup> = {
  title: "UI/RadioGroup",
  component: RadioGroup,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof RadioGroup>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <RadioGroup defaultValue="branch-a">
        <div className="flex items-center gap-2">
          <RadioGroupItem value="branch-a" id="ra" />
          <Label htmlFor="ra">{t("Branch A – Downtown", "الفرع أ – وسط المدينة")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="branch-b" id="rb" />
          <Label htmlFor="rb">{t("Branch B – Maadi", "الفرع ب – المعادي")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="branch-c" id="rc" />
          <Label htmlFor="rc">{t("Branch C – New Cairo", "الفرع ج – القاهرة الجديدة")}</Label>
        </div>
      </RadioGroup>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const radios = canvas.getAllByRole("radio")
    await expect(radios[0]).toHaveAttribute("aria-checked", "true")
    await userEvent.click(radios[1])
    await expect(radios[1]).toHaveAttribute("aria-checked", "true")
    await expect(radios[0]).toHaveAttribute("aria-checked", "false")
  },
}

export const Disabled: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <RadioGroup defaultValue="low">
        <div className="flex items-center gap-2">
          <RadioGroupItem value="high" id="ph" disabled />
          <Label htmlFor="ph" className="opacity-50">{t("High Priority", "أولوية عالية")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="low" id="pl" />
          <Label htmlFor="pl">{t("Low Priority", "أولوية منخفضة")}</Label>
        </div>
      </RadioGroup>
    )
  },
}

export const Invalid: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <RadioGroup defaultValue="">
        <div className="flex items-center gap-2">
          <RadioGroupItem value="yes" id="iy" aria-invalid />
          <Label htmlFor="iy">{t("Yes", "نعم")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="no" id="in" aria-invalid />
          <Label htmlFor="in">{t("No", "لا")}</Label>
        </div>
      </RadioGroup>
    )
  },
}
