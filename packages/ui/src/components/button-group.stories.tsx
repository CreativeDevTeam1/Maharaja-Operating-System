import type { Meta, StoryObj } from "@storybook/react"
import { expect, fn, userEvent, within } from "@storybook/test"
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
  args: {
    "aria-label": "Inventory request pagination",
    onClick: fn(),
  },
  render: (args, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <ButtonGroup {...args}>
        <Button variant="outline">{t("Previous", "السابق")}</Button>
        <Button variant="outline">{t("Next", "التالي")}</Button>
      </ButtonGroup>
    )
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole("group", { name: "Inventory request pagination" }),
    ).toBeVisible()
    const next = canvas.getByRole("button", { name: "Next" })
    next.focus()
    await userEvent.keyboard("{Enter}")
    await expect(args.onClick).toHaveBeenCalledTimes(1)
  },
}

export const WithInput: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <ButtonGroup aria-label={t("Quantity and unit", "الكمية ووحدة القياس")}>
        <ButtonGroupText>{t("kg", "كجم")}</ButtonGroupText>
        <Input
          type="number"
          aria-label={t("Quantity", "الكمية")}
          placeholder="0.00"
          className="w-28"
        />
      </ButtonGroup>
    )
  },
}

export const WithSeparator: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <ButtonGroup aria-label={t("Data actions", "إجراءات البيانات")}>
        <Button variant="outline">{t("Export", "تصدير")}</Button>
        <ButtonGroupSeparator />
        <Button variant="outline">{t("Import", "استيراد")}</Button>
      </ButtonGroup>
    )
  },
}

export const Vertical: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <ButtonGroup
        orientation="vertical"
        aria-label={t("Adjustment reasons", "أسباب التسوية")}
      >
        <Button variant="outline">{t("Damage", "تلف")}</Button>
        <Button variant="outline">{t("Waste", "هدر")}</Button>
        <Button variant="outline">{t("Count correction", "تصحيح الجرد")}</Button>
      </ButtonGroup>
    )
  },
}
