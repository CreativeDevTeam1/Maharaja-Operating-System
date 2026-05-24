
"use client"

import * as React from "react"
import Image from "next/image"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Building2,
  Package,
  Boxes,
  Bell,
  Settings,
  ChevronRight,
  Sun,
  Moon,
  PackageCheck,
  Send,
  Truck,
  UserMinus,
  SlidersHorizontal,
} from "lucide-react"
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
  SidebarInset,
  SidebarTrigger,
  SidebarRail,
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Separator,
  TooltipProvider,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  useTheme,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard",     labelAr: "الرئيسية",  href: "/dashboard" },
  { icon: Building2,       label: "Suppliers",     labelAr: "الموردون",  href: "/dashboard/suppliers" },
  { icon: Package,         label: "SKUs",          labelAr: "الوحدات",   href: "/dashboard/skus" },
  { icon: Boxes,           label: "Inventory Workspace", labelAr: "مساحة عمل المخزون", href: "/dashboard/inventory" },
  { icon: Bell,            label: "Notifications", labelAr: "الإشعارات", href: "/dashboard/notifications", badge: 3 },
]

const bottomItems = [
  { icon: Settings, label: "Settings", labelAr: "الإعدادات", href: "/dashboard/settings" },
]

const quickActions = [
  { icon: PackageCheck,     label: "New Goods Receipt",      labelAr: "استلام بضاعة" },
  { icon: Send,             label: "Open Dispatch Queue",    labelAr: "قائمة الصرف" },
  { icon: Truck,            label: "Record Branch Dispatch", labelAr: "صرف لفرع" },
  { icon: UserMinus,        label: "Employee Consumption",   labelAr: "استهلاك موظف" },
  { icon: SlidersHorizontal, label: "Create Adjustment",    labelAr: "تسوية جديدة" },
]

const allNavItems = [...navItems, ...bottomItems]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const { language, toggleLanguage } = useLanguagePreference()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  const isRtl = language === "ar"
  const logoSrc = mounted && theme === "dark"
    ? "/Responsive-logo-dark-mode.svg"
    : "/Responsive-logo-light-mode.svg"

  // Build breadcrumb from current pathname
  const breadcrumbs = React.useMemo(() => {
    const segments = pathname.split("/").filter(Boolean)
    return segments.map((seg, i) => {
      const href = "/" + segments.slice(0, i + 1).join("/")
      const found = allNavItems.find((n) => n.href === href)
      const label = found?.label ?? (seg.charAt(0).toUpperCase() + seg.slice(1))
      const labelAr = found?.labelAr ?? seg
      return { href, label, labelAr, isLast: i === segments.length - 1 }
    })
  }, [pathname, isRtl])

  return (
    <TooltipProvider delayDuration={150}>
    <SidebarProvider>
      <Sidebar collapsible="icon" side={isRtl ? "right" : "left"}>
        {/* Header */}
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <a href="/dashboard">
                  <div className="flex items-center justify-center size-8 rounded-lg bg-[rgb(241,91,42)]/15 ring-1 ring-[rgb(241,91,42)]/30 shrink-0">
                    <Image src={logoSrc} alt="Maharaja" width={20} height={20} />
                  </div>
                  <div className="flex flex-col leading-none">
                    <span className="font-semibold text-sm">Maharaja</span>
                    <span className="text-xs text-sidebar-foreground/50">Factory OS</span>
                  </div>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {/* Main nav */}
          <SidebarGroup>
            <SidebarGroupLabel>{isRtl ? "التنقل" : "Navigation"}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild={!item.disabled}
                      isActive={pathname === item.href}
                      tooltip={isRtl ? item.labelAr : item.label}
                      className={cn(item.disabled && "cursor-not-allowed opacity-50")}
                    >
                      {item.disabled ? (
                        <span>
                          <item.icon />
                          <span>{isRtl ? item.labelAr : item.label}</span>
                        </span>
                      ) : (
                        <a href={item.href}>
                          <item.icon />
                          <span>{isRtl ? item.labelAr : item.label}</span>
                        </a>
                      )}
                    </SidebarMenuButton>
                    {item.badge && (
                      <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* Quick actions */}
          <SidebarGroup>
            <SidebarGroupLabel>{isRtl ? "إجراءات سريعة" : "Quick Actions"}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {quickActions.map((action) => (
                  <SidebarMenuItem key={action.label}>
                    <SidebarMenuButton
                      tooltip={isRtl ? action.labelAr : action.label}
                      className="text-sidebar-foreground/70 hover:text-sidebar-foreground"
                    >
                      <action.icon className="text-[rgb(241,91,42)]" />
                      <span>{isRtl ? action.labelAr : action.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* Settings */}
          <SidebarGroup className="mt-auto">
            <SidebarGroupContent>
              <SidebarMenu>
                {bottomItems.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild tooltip={isRtl ? item.labelAr : item.label}>
                      <a href={item.href}>
                        <item.icon />
                        <span>{isRtl ? item.labelAr : item.label}</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        {/* Footer – user */}
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" tooltip="Admin">
                <Avatar size="sm" className="shrink-0">
                  <AvatarFallback className="bg-[rgb(241,91,42)]/15 text-[rgb(241,91,42)] text-xs font-semibold">
                    KH
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col leading-none min-w-0">
                  <span className="font-medium text-sm truncate">Khalifa</span>
                  <span className="text-xs text-sidebar-foreground/50 truncate">Admin</span>
                </div>
                <ChevronRight className="ms-auto size-4 shrink-0 text-sidebar-foreground/40" />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border/60 bg-background/80 backdrop-blur-sm px-4 sticky top-0 z-10">
          <SidebarTrigger className="-ms-1" />
          <Separator orientation="vertical" className="h-4" />

          {/* Breadcrumb */}
          <Breadcrumb>
            <BreadcrumbList className="text-xs">
              {breadcrumbs.map((crumb, i) => (
                <React.Fragment key={crumb.href}>
                  {i > 0 && <BreadcrumbSeparator className="rtl:rotate-180" />}
                  <BreadcrumbItem>
                    {crumb.isLast ? (
                      <BreadcrumbPage className="text-xs font-medium">
                        {isRtl ? crumb.labelAr : crumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink href={crumb.href} className="text-xs">
                        {isRtl ? crumb.labelAr : crumb.label}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex-1" />

          {/* Controls */}
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-full text-muted-foreground"
              onClick={toggleLanguage}
            >
              <span className="text-xs font-semibold">{isRtl ? "EN" : "ع"}</span>
            </Button>
            {mounted && (
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full text-muted-foreground"
                onClick={toggleTheme}
              >
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
            )}
            <Button variant="ghost" size="icon" className="size-8 rounded-full text-muted-foreground relative">
              <Bell className="size-4" />
              <Badge className="absolute -top-0.5 -end-0.5 size-4 p-0 text-[10px] flex items-center justify-center">
                3
              </Badge>
            </Button>
            <Avatar size="sm" className="ms-1 cursor-pointer">
              <AvatarFallback className="bg-[rgb(241,91,42)]/15 text-[rgb(241,91,42)] text-xs font-semibold">
                KH
              </AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
    </TooltipProvider>
  )
}
