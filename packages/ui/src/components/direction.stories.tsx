import type { Meta, StoryObj } from "@storybook/react"
import { DirectionProvider, useDirection } from "./direction"

function DirectionValue() {
  const direction = useDirection()
  return <output className="rounded-md border px-3 py-2 font-mono text-sm">{direction}</output>
}

const meta = {
  title: "UI/DirectionProvider",
  component: DirectionProvider,
  tags: ["autodocs"],
} satisfies Meta<typeof DirectionProvider>

export default meta
type Story = StoryObj<typeof meta>

export const LTR: Story = {
  args: { dir: "ltr", children: <DirectionValue /> },
}

export const RTL: Story = {
  args: { dir: "rtl", children: <DirectionValue /> },
}
