import type { Meta, StoryObj } from "@storybook/react"
import { ButtonGroup, ButtonGroupText, ButtonGroupSeparator } from "./button-group"
import { Button } from "./button"
import { Input } from "./input"

const meta: Meta<typeof ButtonGroup> = {
  title: "UI/ButtonGroup",
  component: ButtonGroup,
  tags: ["autodocs"],
  argTypes: {
    orientation: { control: "select", options: ["horizontal", "vertical"] },
  },
  args: { orientation: "horizontal" },
}

export default meta
type Story = StoryObj<typeof ButtonGroup>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ButtonGroup>
        <Button variant="outline">{t("Previous", "السابق")}</Button>
        <Button variant="outline">{t("Next", "التالي")}</Button>
      </ButtonGroup>
    )
  },
}

export const WithInput: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ButtonGroup>
        <ButtonGroupText>{t("kg", "كجم")}</ButtonGroupText>
        <Input type="number" placeholder="0.00" className="w-28" />
      </ButtonGroup>
    )
  },
}

export const WithSeparator: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ButtonGroup>
        <Button variant="outline">{t("Export", "تصدير")}</Button>
        <ButtonGroupSeparator />
        <Button variant="outline">{t("Import", "استيراد")}</Button>
      </ButtonGroup>
    )
  },
}

export const Vertical: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ButtonGroup orientation="vertical">
        <Button variant="outline">{t("Option A", "الخيار أ")}</Button>
        <Button variant="outline">{t("Option B", "الخيار ب")}</Button>
        <Button variant="outline">{t("Option C", "الخيار ج")}</Button>
      </ButtonGroup>
    )
  },
}
