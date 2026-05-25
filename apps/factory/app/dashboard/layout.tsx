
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
  BadgeAlert,
  FileText,
  Settings,
  ChevronRight,
  MoreHorizontal,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DirectionToggle,
  NotificationBell,
  type NotificationItem,
  useTheme,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard",     labelAr: "الرئيسية",  href: "/dashboard" },
  { icon: Building2,       label: "Suppliers",     labelAr: "الموردون",  href: "/dashboard/suppliers" },
  { icon: Package,         label: "SKUs",          labelAr: "الوحدات",   href: "/dashboard/skus" },
  { icon: Boxes,           label: "Inventory Workspace", labelAr: "مساحة عمل المخزون", href: "/dashboard/inventory" },
  { icon: BadgeAlert,      label: "Alerts & Monitoring", labelAr: "التنبيهات والمراقبة", href: "/dashboard/inventory/alerts-monitoring", badge: 7 },
  { icon: FileText,        label: "Documents & Finance", labelAr: "المستندات والمالية", href: "/dashboard/inventory/documents-finance-status" },
  { icon: Bell,            label: "Notifications", labelAr: "الإشعارات", href: "/dashboard/notifications", badge: 3 },
]

const bottomItems = [
  { icon: Settings, label: "Settings", labelAr: "الإعدادات", href: "/dashboard/settings" },
]

const routeItems = [
  { label: "New Goods Receipt", labelAr: "استلام بضاعة جديد", href: "/dashboard/inventory/new-goods-receipt" },
  { label: "Goods Receipt Result", labelAr: "نتيجة استلام البضاعة", href: "/dashboard/inventory/goods-receipts/saved" },
  { label: "Kitchen Dispatch Queue", labelAr: "قائمة صرف المطبخ", href: "/dashboard/inventory/kitchen-dispatch-queue" },
  { label: "Record Dispatch", labelAr: "تسجيل الصرف", href: "/dashboard/inventory/kitchen-dispatch-queue/record-dispatch" },
  { label: "Dispatch Result", labelAr: "نتيجة الصرف", href: "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result" },
  { label: "Branch Direct Distribution Queue", labelAr: "قائمة التوزيع المباشر للفروع", href: "/dashboard/inventory/branch-direct-distribution-queue" },
  { label: "Record Branch Dispatch", labelAr: "تسجيل صرف الفرع", href: "/dashboard/inventory/branch-direct-distribution-queue/record-dispatch" },
  { label: "Branch Dispatch Result", labelAr: "نتيجة صرف الفرع", href: "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result" },
  { label: "Employee Consumption Record", labelAr: "سجل استهلاك الموظفين", href: "/dashboard/inventory/employee-consumption-record" },
  { label: "Employee Consumption Approval Status", labelAr: "حالة اعتماد استهلاك الموظفين", href: "/dashboard/inventory/employee-consumption-record/approval-status" },
  { label: "Inventory Adjustment", labelAr: "تسوية المخزون", href: "/dashboard/inventory/inventory-adjustment" },
  { label: "Inventory Adjustment Approval Status", labelAr: "حالة اعتماد تسوية المخزون", href: "/dashboard/inventory/inventory-adjustment/approval-status" },
  { label: "Alerts & Monitoring", labelAr: "التنبيهات والمراقبة", href: "/dashboard/inventory/alerts-monitoring" },
  { label: "Alert Detail", labelAr: "تفاصيل التنبيه", href: "/dashboard/inventory/alerts-monitoring/alert-detail" },
  { label: "Documents & Finance Status", labelAr: "المستندات وحالة الدفع المالي", href: "/dashboard/inventory/documents-finance-status" },
]

const quickActions = [
  { icon: PackageCheck,     label: "New Goods Receipt",      labelAr: "استلام بضاعة", href: "/dashboard/inventory/new-goods-receipt" },
  { icon: Send,             label: "Open Dispatch Queue",    labelAr: "قائمة الصرف", href: "/dashboard/inventory/kitchen-dispatch-queue" },
  { icon: Truck,            label: "Record Branch Dispatch", labelAr: "صرف لفرع", href: "/dashboard/inventory/branch-direct-distribution-queue" },
  { icon: UserMinus,        label: "Employee Consumption",   labelAr: "استهلاك موظف", href: "/dashboard/inventory/employee-consumption-record" },
  { icon: SlidersHorizontal, label: "Create Adjustment",    labelAr: "تسوية جديدة", href: "/dashboard/inventory/inventory-adjustment" },
]

const allNavItems = [...navItems, ...bottomItems, ...routeItems]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const { language, toggleLanguage } = useLanguagePreference()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  const [sidebarOpen, setSidebarOpen] = React.useState(true)
  React.useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)")
    setSidebarOpen(mql.matches)
    const handler = (e: MediaQueryListEvent) => setSidebarOpen(e.matches)
    mql.addEventListener("change", handler)
    return () => mql.removeEventListener("change", handler)
  }, [])

  const isRtl = language === "ar"

  React.useEffect(() => {
    document.documentElement.dir = isRtl ? "rtl" : "ltr"
    document.documentElement.lang = isRtl ? "ar" : "en"
  }, [isRtl])

  const logoSrc = mounted && theme === "dark"
    ? "/Responsive-logo-dark-mode.svg"
    : "/Responsive-logo-light-mode.svg"

  const notificationItems: NotificationItem[] = React.useMemo(
    () => [
      {
        id: "n-1",
        kind: "urgent",
        title: isRtl ? "فشل الدفع المالي على INV-9913" : "Finance push failed for INV-9913",
        message: isRtl
          ? "فشل ترحيل فاتورة الشراء INV-9913 ثلاث مرات (مهلة 504)."
          : "PurchaseInvoice INV-9913 failed 3× with gateway timeout (504).",
        time: isRtl ? "منذ 5 دقائق" : "5 min ago",
        unread: true,
        priority: "Critical",
        href: "/dashboard/inventory/documents-finance-status?tab=push-log",
      },
      {
        id: "n-2",
        kind: "warning",
        title: isRtl ? "تنبيه مخزون منخفض" : "Low stock alert",
        message: isRtl
          ? "زيت الزيتون البكر 5L انخفض إلى 3,200 جرام."
          : "Olive Oil Extra Virgin · 5L dropped to 3,200 g.",
        time: isRtl ? "منذ 12 دقيقة" : "12 min ago",
        unread: true,
        priority: "High",
        href: "/dashboard/inventory/alerts-monitoring?category=LOW_STOCK",
      },
      {
        id: "n-3",
        kind: "warning",
        title: isRtl ? "دفعة قرب الصلاحية" : "Near-expiry batch",
        message: isRtl
          ? "B-3398 (كريمة) ينتهي خلال 12 يوما."
          : "B-3398 (Heavy Cream) expires in 12 days.",
        time: isRtl ? "منذ 38 دقيقة" : "38 min ago",
        unread: true,
        priority: "High",
        href: "/dashboard/inventory/alerts-monitoring?category=NEAR_EXPIRY",
      },
      {
        id: "n-4",
        kind: "success",
        title: isRtl ? "تم تسجيل الصرف KR-2034" : "Dispatch recorded · KR-2034",
        message: isRtl ? "تم صرف 48,000 جرام كريمة للمطبخ الرئيسي." : "48,000 g Heavy Cream dispatched to Main Kitchen.",
        time: isRtl ? "منذ ساعة" : "1 h ago",
        unread: false,
        href: "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result",
      },
      {
        id: "n-5",
        kind: "info",
        title: isRtl ? "تم اعتماد تسوية المخزون" : "Inventory adjustment approved",
        message: isRtl ? "اعتمد المدير العام تسوية ADJ-20260525-DEMO." : "GM approved adjustment ADJ-20260525-DEMO.",
        time: isRtl ? "منذ ساعتين" : "2 h ago",
        unread: false,
        href: "/dashboard/inventory/inventory-adjustment/approval-status",
      },
    ],
    [isRtl],
  )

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
    <SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>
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
                      asChild
                      isActive={pathname === item.href}
                      tooltip={isRtl ? item.labelAr : item.label}
                    >
                      <a href={item.href}>
                        <item.icon />
                        <span>{isRtl ? item.labelAr : item.label}</span>
                      </a>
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
                      asChild={!!action.href}
                      tooltip={isRtl ? action.labelAr : action.label}
                      className="text-sidebar-foreground/70 hover:text-sidebar-foreground"
                    >
                      {action.href ? (
                        <a href={action.href}>
                          <action.icon className="text-[rgb(241,91,42)]" />
                          <span>{isRtl ? action.labelAr : action.label}</span>
                        </a>
                      ) : (
                        <>
                          <action.icon className="text-[rgb(241,91,42)]" />
                          <span>{isRtl ? action.labelAr : action.label}</span>
                        </>
                      )}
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
                  <AvatarFallback className="bg-blue-500/10 text-blue-700 dark:text-blue-400 text-xs font-semibold">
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
        <header className="flex h-14 shrink-0 items-center gap-2 sm:gap-3 border-b border-border/60 bg-background/80 backdrop-blur-sm px-3 sm:px-4 sticky top-0 z-10" dir={isRtl ? "rtl" : "ltr"}>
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
          <div className="hidden items-center gap-1 sm:flex">
            <DirectionToggle />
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
            <NotificationBell
              items={notificationItems}
              heading={isRtl ? "الإشعارات" : "Notifications"}
              emptyLabel={isRtl ? "لا توجد إشعارات جديدة." : "You're all caught up."}
              viewAllHref="/dashboard/notifications"
              viewAllLabel={isRtl ? "عرض الكل" : "View all"}
              markAllLabel={isRtl ? "تعليم الكل كمقروء" : "Mark all read"}
              ariaLabel={isRtl ? "الإشعارات" : "Notifications"}
              align={isRtl ? "start" : "end"}
            />
            <Avatar size="sm" className="ms-1 cursor-pointer">
              <AvatarFallback className="bg-blue-500/10 text-blue-700 dark:text-blue-400 text-xs font-semibold">
                KH
              </AvatarFallback>
            </Avatar>
          </div>

          <DropdownMenu dir={isRtl ? "rtl" : "ltr"}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-full text-muted-foreground sm:hidden"
                aria-label={isRtl ? "فتح قائمة شريط التنقل" : "Open navigation menu"}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={isRtl ? "start" : "end"} className="w-56">
              <DropdownMenuLabel>{isRtl ? "إجراءات سريعة" : "Quick actions"}</DropdownMenuLabel>
              <DropdownMenuItem onClick={toggleLanguage} className="cursor-pointer">
                <span className="flex size-7 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                  {isRtl ? "EN" : "ع"}
                </span>
                <span>{isRtl ? "Switch to English" : "Switch to Arabic"}</span>
              </DropdownMenuItem>
              {mounted && (
                <DropdownMenuItem onClick={toggleTheme} className="cursor-pointer">
                  <span className="flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  </span>
                  <span>{theme === "dark" ? (isRtl ? "الوضع الفاتح" : "Light mode") : (isRtl ? "الوضع الداكن" : "Dark mode")}</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="cursor-pointer">
                <span className="relative flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Bell className="size-4" />
                  <Badge className="absolute -top-1 -end-1 size-4 p-0 text-[10px] flex items-center justify-center">
                    3
                  </Badge>
                </span>
                <span>{isRtl ? "الإشعارات" : "Notifications"}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer">
                <Avatar size="sm" className="shrink-0">
                  <AvatarFallback className="bg-blue-500/10 text-blue-700 dark:text-blue-400 text-xs font-semibold">
                    KH
                  </AvatarFallback>
                </Avatar>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-foreground">Khalifa</span>
                  <span className="truncate text-xs text-muted-foreground">Admin</span>
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto" dir={isRtl ? "rtl" : "ltr"}>
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
    </TooltipProvider>
  )
}
