import type { Meta, StoryObj } from "@storybook/react"
import { Label } from "./label"

const meta: Meta<typeof Label> = {
  title: "UI/Label",
  component: Label,
  tags: ["autodocs"],
  argTypes: {
    children: { control: "text" },
  },
  args: {
    children: "Label",
  },
}

export default meta
type Story = StoryObj<typeof Label>

export const Default: Story = {
  args: { children: "SKU Code" },
  parameters: { ar: { children: "رمز المنتج" } },
}

export const Required: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <Label>
        {isRtl ? "الكمية" : "Quantity"}
        {" "}<span className="text-destructive">*</span>
      </Label>
    )
  },
}
