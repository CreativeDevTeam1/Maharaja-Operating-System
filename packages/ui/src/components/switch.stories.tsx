import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect } from "@storybook/test"
import { Switch } from "./switch"
import { Label } from "./label"

const meta: Meta<typeof Switch> = {
  title: "UI/Switch",
  component: Switch,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Switch expresses an entity state or setting that the user is turning on or off — " +
          "Active/Inactive, Enable/Disable, feature flags, preferences. It is never a filter. " +
          "To narrow a data set use Select, SearchInput, or FilterMultiSelect.",
      },
    },
  },
  argTypes: {
    size: {
      control: "select",
      options: ["sm", "default"],
    },
    disabled: { control: "boolean" },
  },
  args: {
    size: "default",
    disabled: false,
  },
}

export default meta
type Story = StoryObj<typeof Switch>

export const Default: Story = {
  args: { "aria-label": "Toggle" } as Story["args"],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const sw = canvas.getByRole("switch")
    await expect(sw).toHaveAttribute("data-state", "unchecked")
    await userEvent.click(sw)
    await expect(sw).toHaveAttribute("data-state", "checked")
  },
}

export const Checked: Story = {
  args: { defaultChecked: true, "aria-label": "Toggle" } as Story["args"],
}

export const Disabled: Story = {
  args: { disabled: true, "aria-label": "Toggle" } as Story["args"],
}

export const DisabledChecked: Story = {
  args: { disabled: true, defaultChecked: true, "aria-label": "Toggle" } as Story["args"],
}

export const WithLabel: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <div className="flex items-center gap-2">
        <Switch id="location-active" defaultChecked />
        <Label htmlFor="location-active">{isRtl ? "الموقع نشط" : "Location active"}</Label>
      </div>
    )
  },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Switch size="sm" defaultChecked id="size-sm" />
          <Label htmlFor="size-sm">{t("Small", "صغير")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch size="default" defaultChecked id="size-default" />
          <Label htmlFor="size-default">{t("Default", "عادي")}</Label>
        </div>
      </div>
    )
  },
}
