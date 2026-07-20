import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, fn } from "@storybook/test"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "./command"
import { BoxesIcon, ClipboardCheckIcon, CookingPotIcon } from "lucide-react"

const commandSelect = fn()

const meta = {
  title: "UI/Command",
  component: Command,
  tags: ["autodocs"],
} satisfies Meta<typeof Command>

export default meta
type Story = StoryObj<typeof meta>

export const FactoryQuickActions: Story = {
  render: (_, context) => {
    const rtl = context.globals.direction === "rtl"
    return (
      <Command className="w-[min(100%,28rem)] border shadow-sm">
        <CommandInput placeholder={rtl ? "ابحث في إجراءات المصنع…" : "Search factory actions…"} />
        <CommandList>
          <CommandEmpty>{rtl ? "لا توجد نتائج." : "No results found."}</CommandEmpty>
          <CommandGroup heading={rtl ? "العمليات" : "Operations"}>
            <CommandItem onSelect={commandSelect}>
              <BoxesIcon />{rtl ? "تسجيل استلام بضاعة" : "Record goods receipt"}<CommandShortcut>G</CommandShortcut>
            </CommandItem>
            <CommandItem><CookingPotIcon />{rtl ? "إنشاء أمر إنتاج" : "Create production order"}</CommandItem>
            <CommandItem><ClipboardCheckIcon />{rtl ? "مراجعة طلبات المخزون" : "Review inventory requests"}</CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole("combobox")
    await userEvent.type(input, "goods")
    await expect(canvas.getByText(/record goods receipt/i)).toBeInTheDocument()
  },
}
