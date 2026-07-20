import type { Meta, StoryObj } from "@storybook/react"
import { FieldControlProvider, useFieldControl } from "./field-control"
import { Label } from "./label"
import { Input } from "./input"

function ContextConsumer() {
  const { controlId, labelId } = useFieldControl()
  return <Input id={controlId} aria-labelledby={labelId} placeholder="5,000 g" />
}

const meta = {
  title: "UI/FieldControlProvider",
  component: FieldControlProvider,
  tags: ["autodocs"],
} satisfies Meta<typeof FieldControlProvider>

export default meta
type Story = StoryObj<typeof meta>

export const AccessibleCompositeField: Story = {
  args: { children: null },
  render: (_, context) => {
    const rtl = context.globals.direction === "rtl"
    return (
      <FieldControlProvider controlId="reorder-level" labelId="reorder-level-label">
        <div className="w-full max-w-sm space-y-2">
          <Label id="reorder-level-label" htmlFor="reorder-level">
            {rtl ? "حد إعادة الطلب بالجرام" : "Reorder level in grams"}
          </Label>
          <ContextConsumer />
        </div>
      </FieldControlProvider>
    )
  },
}
