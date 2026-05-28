import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect } from "@storybook/test"
import { ToggleGroup, ToggleGroupItem } from "./toggle-group"
import { AlignLeftIcon, AlignCenterIcon, AlignRightIcon } from "lucide-react"

const meta: Meta<typeof ToggleGroup> = {
  title: "UI/ToggleGroup",
  component: ToggleGroup,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof ToggleGroup>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ToggleGroup type="single" defaultValue="all">
        <ToggleGroupItem value="all">{t("All", "الكل")}</ToggleGroupItem>
        <ToggleGroupItem value="pending">{t("Pending", "معلق")}</ToggleGroupItem>
        <ToggleGroupItem value="dispatched">{t("Dispatched", "مُصرَّف")}</ToggleGroupItem>
      </ToggleGroup>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const items = canvas.getAllByRole("radio")
    await expect(items[0]).toHaveAttribute("data-state", "on")
    await userEvent.click(items[1])
    await expect(items[1]).toHaveAttribute("data-state", "on")
    await expect(items[0]).toHaveAttribute("data-state", "off")
  },
}

export const Outline: Story = {
  render: () => (
    <ToggleGroup type="single" variant="outline" spacing={0}>
      <ToggleGroupItem value="left" aria-label="Align left"><AlignLeftIcon /></ToggleGroupItem>
      <ToggleGroupItem value="center" aria-label="Align center"><AlignCenterIcon /></ToggleGroupItem>
      <ToggleGroupItem value="right" aria-label="Align right"><AlignRightIcon /></ToggleGroupItem>
    </ToggleGroup>
  ),
}

export const Multiple: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ToggleGroup type="multiple">
        <ToggleGroupItem value="critical">{t("Critical", "حرج")}</ToggleGroupItem>
        <ToggleGroupItem value="warning">{t("Warning", "تحذير")}</ToggleGroupItem>
        <ToggleGroupItem value="info">{t("Info", "معلومة")}</ToggleGroupItem>
      </ToggleGroup>
    )
  },
}
