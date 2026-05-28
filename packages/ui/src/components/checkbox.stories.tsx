import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect } from "@storybook/test"
import { Checkbox } from "./checkbox"
import { Label } from "./label"

const meta: Meta<typeof Checkbox> = {
  title: "UI/Checkbox",
  component: Checkbox,
  tags: ["autodocs"],
  argTypes: {
    disabled: { control: "boolean" },
  },
  args: {
    disabled: false,
  },
}

export default meta
type Story = StoryObj<typeof Checkbox>

export const Default: Story = {
  args: { "aria-label": "Accept" } as Story["args"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const checkbox = canvas.getByRole("checkbox")
    await expect(checkbox).toHaveAttribute("aria-checked", "false")
    await userEvent.click(checkbox)
    await expect(checkbox).toHaveAttribute("aria-checked", "true")
  },
}

export const Checked: Story = {
  args: { defaultChecked: true, "aria-label": "Accept" } as Story["args"],
}

export const Disabled: Story = {
  args: { disabled: true, "aria-label": "Accept" } as Story["args"],
}

export const DisabledChecked: Story = {
  args: { disabled: true, defaultChecked: true, "aria-label": "Accept" } as Story["args"],
}

export const Invalid: Story = {
  args: { "aria-invalid": true, "aria-label": "Accept" } as Story["args"],
}

export const WithLabel: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <div className="flex items-center gap-2">
        <Checkbox id="terms" />
        <Label htmlFor="terms">{isRtl ? "قبول الشروط والأحكام" : "Accept terms and conditions"}</Label>
      </div>
    )
  },
}

export const AllStates: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Checkbox id="s1" />
          <Label htmlFor="s1">{t("Unchecked", "غير محدد")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="s2" defaultChecked />
          <Label htmlFor="s2">{t("Checked", "محدد")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="s3" disabled />
          <Label htmlFor="s3" className="opacity-50">{t("Disabled", "معطّل")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="s4" disabled defaultChecked />
          <Label htmlFor="s4" className="opacity-50">{t("Disabled checked", "محدد ومعطّل")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="s5" aria-invalid />
          <Label htmlFor="s5">{t("Invalid", "غير صحيح")}</Label>
        </div>
      </div>
    )
  },
}
