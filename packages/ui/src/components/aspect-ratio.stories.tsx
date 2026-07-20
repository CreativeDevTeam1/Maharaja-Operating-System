import type { Meta, StoryObj } from "@storybook/react"
import { AspectRatio } from "./aspect-ratio"

const meta: Meta<typeof AspectRatio> = {
  title: "UI/AspectRatio",
  component: AspectRatio,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof AspectRatio>

export const SixteenByNine: Story = {
  render: () => (
    <div className="w-full max-w-">
      <AspectRatio ratio={16 / 9} className="rounded-lg overflow-hidden bg-muted flex items-center justify-center text-sm text-foreground">
        16 / 9
      </AspectRatio>
    </div>
  ),
}

export const Square: Story = {
  render: () => (
    <div className="w-48">
      <AspectRatio ratio={1} className="rounded-lg overflow-hidden bg-muted flex items-center justify-center text-sm text-foreground">
        1 / 1
      </AspectRatio>
    </div>
  ),
}

export const FourByThree: Story = {
  render: () => (
    <div className="w-full max-w-">
      <AspectRatio ratio={4 / 3} className="rounded-lg overflow-hidden bg-muted flex items-center justify-center text-sm text-foreground">
        4 / 3
      </AspectRatio>
    </div>
  ),
}
