import type { Meta, StoryObj } from "@storybook/react"
import { Kbd, KbdGroup } from "./kbd"

const meta: Meta<typeof Kbd> = {
  title: "UI/Kbd",
  component: Kbd,
  tags: ["autodocs"],
  argTypes: {
    children: { control: "text" },
  },
  args: { children: "⌘" },
}

export default meta
type Story = StoryObj<typeof Kbd>

export const Default: Story = {
  args: { children: "⌘" },
}

export const Combination: Story = {
  render: () => (
    <KbdGroup>
      <Kbd>⌘</Kbd>
      <Kbd>K</Kbd>
    </KbdGroup>
  ),
}

export const InText: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <p className="text-sm text-muted-foreground">
        {t("Press", "اضغط")} <Kbd>⌘</Kbd> <Kbd>K</Kbd> {t("to open the command palette.", "لفتح لوحة الأوامر.")}
      </p>
    )
  },
}
