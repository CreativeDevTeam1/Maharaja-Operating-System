import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import { FilterMultiSelect, type FilterMultiSelectOption, type FilterMultiSelectProps } from "./filter-multi-select"
import { Label } from "./label"

const meta: Meta<typeof FilterMultiSelect> = {
  title: "UI/FilterMultiSelect",
  component: FilterMultiSelect,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Approved replacement for stacks of boolean filter switches. Independent, combinable " +
          "refinements collapse into one labelled dropdown that stays aligned in a filter row. " +
          "Switches are reserved for entity state and settings, never for filtering.",
      },
    },
  },
  argTypes: {
    width: { control: "select", options: ["full", "content"] },
    size: { control: "select", options: ["sm", "default"] },
    disabled: { control: "boolean" },
  },
  args: {
    width: "content",
    size: "default",
    disabled: false,
  },
}

export default meta
type Story = StoryObj<typeof FilterMultiSelect>

type DemoProps = Partial<FilterMultiSelectProps> & {
  isRtl: boolean
  initial?: string[]
}

function refinementOptions(isRtl: boolean): FilterMultiSelectOption[] {
  return [
    { value: "partialOnly", label: isRtl ? "الجزئية فقط" : "Partial only" },
    { value: "waitingConfirmation", label: isRtl ? "بانتظار التأكيد" : "Waiting confirmation" },
    { value: "discrepancyOnly", label: isRtl ? "الاختلافات فقط" : "Discrepancy only" },
  ]
}

/** Stateful harness so every story exercises real selection behaviour. */
function RefinementsFilter({ isRtl, initial = [], ...props }: DemoProps) {
  const [value, setValue] = React.useState<string[]>(initial)
  return (
    <FilterMultiSelect
      label={isRtl ? "عوامل التصفية" : "Refinements"}
      placeholder={isRtl ? "كل الأصناف" : "All lines"}
      clearLabel={isRtl ? "مسح عوامل التصفية" : "Clear refinements"}
      summaryLabel={(count) => (isRtl ? `${count} عوامل تصفية` : `${count} refinements`)}
      options={refinementOptions(isRtl)}
      {...props}
      value={value}
      onValueChange={setValue}
    />
  )
}

/** Localized copy the play functions assert against, per direction. */
const playCopy = {
  ltr: {
    trigger: "Refinements",
    placeholder: "All lines",
    partial: "Partial only",
    discrepancy: "Discrepancy only",
    clear: "Clear refinements",
    summary: "2 refinements",
  },
  rtl: {
    trigger: "عوامل التصفية",
    placeholder: "كل الأصناف",
    partial: "الجزئية فقط",
    discrepancy: "الاختلافات فقط",
    clear: "مسح عوامل التصفية",
    summary: "2 عوامل تصفية",
  },
} as const

export const Default: Story = {
  render: (args, context) => (
    <RefinementsFilter {...args} isRtl={context.globals.direction === "rtl"} />
  ),
  play: async ({ canvasElement, globals }) => {
    const t = playCopy[globals.direction === "rtl" ? "rtl" : "ltr"]
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button", { name: t.trigger })
    await expect(trigger).toHaveTextContent(t.placeholder)

    await userEvent.click(trigger)
    await userEvent.click(await screen.findByRole("checkbox", { name: t.partial }))
    await expect(trigger).toHaveTextContent(t.partial)

    await userEvent.click(screen.getByRole("checkbox", { name: t.discrepancy }))
    await expect(trigger).toHaveTextContent(t.summary)

    // Leave the control cleared so downstream E2E starts from a known state.
    await userEvent.click(screen.getByRole("button", { name: t.clear }))
    await expect(trigger).toHaveTextContent(t.placeholder)
    await userEvent.keyboard("{Escape}")

    canvasElement.setAttribute("data-play-complete", "true")
  },
}

export const WithSelection: Story = {
  render: (args, context) => (
    <RefinementsFilter
      {...args}
      isRtl={context.globals.direction === "rtl"}
      initial={["partialOnly", "discrepancyOnly"]}
    />
  ),
}

export const Disabled: Story = {
  render: (args, context) => (
    <RefinementsFilter {...args} disabled isRtl={context.globals.direction === "rtl"} />
  ),
}

export const KeyboardNavigation: Story = {
  render: (args, context) => (
    <RefinementsFilter {...args} isRtl={context.globals.direction === "rtl"} />
  ),
  play: async ({ canvasElement, globals }) => {
    const t = playCopy[globals.direction === "rtl" ? "rtl" : "ltr"]
    const canvas = within(canvasElement)
    const trigger = canvas.getByRole("button", { name: t.trigger })

    trigger.focus()
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{Enter}")

    const partial = await screen.findByRole("checkbox", { name: t.partial })
    await userEvent.tab()
    await expect(partial).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(partial).toBeChecked()

    canvasElement.setAttribute("data-play-complete", "true")
  },
}

export const InFilterRow: Story = {
  render: (args, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <div className="flex w-full flex-wrap items-end gap-3">
        <div className="w-full space-y-1.5 sm:w-52">
          <Label className="text-xs">{isRtl ? "عوامل التصفية" : "Refinements"}</Label>
          <RefinementsFilter {...args} width="full" isRtl={isRtl} initial={["partialOnly"]} />
        </div>
      </div>
    )
  },
}
