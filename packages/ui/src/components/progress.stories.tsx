import type { Meta, StoryObj } from "@storybook/react"
import { Progress } from "./progress"

const meta: Meta<typeof Progress> = {
  title: "UI/Progress",
  component: Progress,
  tags: ["autodocs"],
  argTypes: {
    value: { control: { type: "range", min: 0, max: 100 } },
  },
  args: { value: 60 },
}

export default meta
type Story = StoryObj<typeof Progress>

export const Default: Story = {
  render: (args) => <Progress {...args} aria-label="Loading" className="w-full max-w-" />,
}

export const AllStages: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-4 w-full max-w-">
        <div>
          <p id="p-0" className="text-xs text-muted-foreground mb-1">0%</p>
          <Progress value={0} aria-labelledby="p-0" />
        </div>
        <div>
          <p id="p-25" className="text-xs text-muted-foreground mb-1">25%</p>
          <Progress value={25} aria-labelledby="p-25" />
        </div>
        <div>
          <p id="p-60" className="text-xs text-muted-foreground mb-1">60%</p>
          <Progress value={60} aria-labelledby="p-60" />
        </div>
        <div>
          <p id="p-100" className="text-xs text-muted-foreground mb-1">{t("Complete", "مكتمل")} 100%</p>
          <Progress value={100} aria-labelledby="p-100" />
        </div>
      </div>
    )
  },
}
