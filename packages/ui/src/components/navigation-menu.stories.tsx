import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "./navigation-menu"

const meta = {
  title: "UI/NavigationMenu",
  component: NavigationMenu,
  tags: ["autodocs"],
} satisfies Meta<typeof NavigationMenu>

export default meta
type Story = StoryObj<typeof meta>

export const FactoryModules: Story = {
  render: (_, context) => {
    const rtl = context.globals.direction === "rtl"
    return (
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>{rtl ? "المخزون" : "Inventory"}</NavigationMenuTrigger>
            <NavigationMenuContent>
              <div className="grid w-[min(24rem,calc(100vw-2rem))] gap-1 sm:grid-cols-2">
                <NavigationMenuLink href="#main-inventory">{rtl ? "المخزون الرئيسي" : "Main Inventory"}</NavigationMenuLink>
                <NavigationMenuLink href="#kitchen-inventory">{rtl ? "مخزون المطبخ" : "Kitchen Inventory"}</NavigationMenuLink>
                <NavigationMenuLink href="#goods-receiving">{rtl ? "استلام البضائع" : "Goods Receiving"}</NavigationMenuLink>
                <NavigationMenuLink href="#stock-transfers">{rtl ? "تحويلات المخزون" : "Stock Transfers"}</NavigationMenuLink>
              </div>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    )
  },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button")
    await userEvent.click(trigger)
    await expect(await screen.findByText(/main inventory|المخزون الرئيسي/i)).toBeInTheDocument()
  },
}
