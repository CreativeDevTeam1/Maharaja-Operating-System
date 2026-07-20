import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect } from "@storybook/test"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "./sidebar"
import { BoxesIcon, ClipboardListIcon, CookingPotIcon, LayoutDashboardIcon } from "lucide-react"
import { TooltipProvider } from "./tooltip"

const meta = {
  title: "UI/Sidebar",
  component: Sidebar,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Sidebar>

export default meta
type Story = StoryObj<typeof meta>

export const FactoryNavigation: Story = {
  render: (_, context) => {
    const rtl = context.globals.direction === "rtl"
    const entries = [
      [LayoutDashboardIcon, rtl ? "لوحة المعلومات" : "Dashboard"],
      [BoxesIcon, rtl ? "المخزون الرئيسي" : "Main Inventory"],
      [ClipboardListIcon, rtl ? "طلبات المخزون" : "Inventory Requests"],
      [CookingPotIcon, rtl ? "أوامر الإنتاج" : "Production Orders"],
    ] as const
    return (
      <TooltipProvider>
        <SidebarProvider defaultOpen autoResponsive={false} className="min-h-[26rem]">
          <Sidebar side={rtl ? "right" : "left"} collapsible="icon">
            <SidebarHeader><span className="px-2 text-sm font-semibold">Maharaja</span></SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>{rtl ? "عمليات المصنع" : "Factory Operations"}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {entries.map(([Icon, label], index) => (
                      <SidebarMenuItem key={label}>
                        <SidebarMenuButton isActive={index === 0} tooltip={label}>
                          <Icon /><span>{label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          <SidebarInset className="min-w-0 p-4">
            <SidebarTrigger />
            <h1 className="mt-6 text-xl font-semibold">{rtl ? "المخزون الرئيسي" : "Main Inventory"}</h1>
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    )
  },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole("button", { name: /toggle sidebar|تبديل الشريط/i })
    await userEvent.click(trigger)
    await expect(canvasElement.querySelector("[data-state='collapsed']")).toBeTruthy()
  },
}
