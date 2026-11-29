"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, LogOut, Moon, MoreHorizontal, Sun } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  NotificationBell,
  Separator,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  findActiveNavigationItem,
  useLanguagePreference,
  useSidebar,
  useTheme,
} from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { roleLabel, useFactoryTranslation } from "@/lib";
import { OfflineIndicator } from "../feedback/offline-indicator";
import { factoryNavGroups } from "../../config/navigation";
import { useShellNotifications } from "../../features/notifications/application/use-shell-notifications";

type FactoryLanguage = "en" | "ar";

const LANGUAGE_OPTIONS: Record<FactoryLanguage, { label: string; description: string }> = {
  en: {
    label: "English",
    description: "Left to right",
  },
  ar: {
    label: "\u0627\u0644\u0639\u0631\u0628\u064a\u0629",
    description: "\u0645\u0646 \u0627\u0644\u064a\u0645\u064a\u0646 \u0625\u0644\u0649 \u0627\u0644\u064a\u0633\u0627\u0631",
  },
};

function initials(name: string | undefined) {
  return (name ?? "User")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function FactoryShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={150}>
      <SidebarProvider>
        <FactoryShellContent>{children}</FactoryShellContent>
      </SidebarProvider>
    </TooltipProvider>
  );
}

function FactoryShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { setLanguage } = useLanguagePreference();
  const { t, language, isRtl } = useFactoryTranslation();
  const { user, logout, can } = useSession();
  const { isMobile, setOpenMobile } = useSidebar();
  const { items: notificationItems, markAllRead } = useShellNotifications();
  const currentLanguage = LANGUAGE_OPTIONS[language as FactoryLanguage] ?? LANGUAGE_OPTIONS.en;
  const primaryNavigationLabel = language === "ar" ? "التنقل الرئيسي" : "Primary navigation";

  const visibleGroups = React.useMemo(() => {
    const allowed = factoryNavGroups.map((group) => ({
      ...group,
      items: group.items.filter((item) => can(item.check)),
    }));
    // Several groups list Notifications so every role finds it, but it must show only once:
    // drop groups that offer nothing else, then keep the first remaining occurrence.
    const withOwnPages = allowed.filter((group) => group.items.some((item) => item.badgeKind !== "notifications"));
    const seen = new Set<string>();
    return (withOwnPages.length > 0 ? withOwnPages : allowed.filter((group) => group.items.length > 0).slice(0, 1))
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (seen.has(item.href)) return false;
          seen.add(item.href);
          return true;
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [can]);

  const activeNavigation = React.useMemo(() => {
    const item = findActiveNavigationItem(
      pathname,
      visibleGroups.flatMap((group) => group.items),
    );
    const group = item
      ? visibleGroups.find((candidate) => candidate.items.includes(item))
      : undefined;

    return { group, item };
  }, [pathname, visibleGroups]);

  const unreadNotificationCount = notificationItems.filter((item) => item.unread).length;
  const unreadAlertCount = notificationItems.filter(
    (item) => item.unread && (item.kind === "urgent" || item.kind === "warning"),
  ).length;

  const badgeCount = React.useCallback(
    (kind: "alerts" | "notifications" | undefined) => {
      if (kind === "alerts") return unreadAlertCount;
      if (kind === "notifications") return unreadNotificationCount;
      return 0;
    },
    [unreadAlertCount, unreadNotificationCount],
  );

  const breadcrumbs = React.useMemo(() => {
    if (pathname === "/dashboard") {
      return [{ href: "/dashboard", label: t("nav.dashboard"), isLast: true }];
    }

    const { group, item } = activeNavigation;
    const result = [{ href: "/dashboard", label: t("nav.dashboard"), isLast: false }];

    if (group) {
      result.push({ href: group.href, label: t(group.labelKey), isLast: false });
    }
    if (item && item.href !== group?.href) {
      result.push({ href: item.href, label: t(item.labelKey), isLast: false });
    }
    if (item && pathname !== item.href) {
      const segment = decodeURIComponent(pathname.split("/").filter(Boolean).at(-1) ?? "");
      result.push({ href: pathname, label: segment.replaceAll("-", " "), isLast: false });
    }
    if (result.length === 1) {
      const segment = decodeURIComponent(pathname.split("/").filter(Boolean).at(-1) ?? "dashboard");
      result.push({ href: pathname, label: segment.replaceAll("-", " "), isLast: false });
    }

    return result.map((crumb, index) => ({ ...crumb, isLast: index === result.length - 1 }));
  }, [activeNavigation, pathname, t]);

  React.useEffect(() => {
    const currentItem = activeNavigation.item;
    const suffix = currentItem && pathname !== currentItem.href
      ? ` — ${decodeURIComponent(pathname.split("/").filter(Boolean).at(-1) ?? "")}`
      : "";
    const pageTitle = currentItem ? `${t(currentItem.labelKey)}${suffix}` : breadcrumbs.at(-1)?.label ?? t("nav.dashboard");
    document.title = `${pageTitle} — Maharaja Factory OS`;
  }, [activeNavigation.item, breadcrumbs, pathname, t]);

  const closeMobileSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [isMobile, setOpenMobile]);

  const handleLanguageChange = React.useCallback(
    (value: string) => {
      setLanguage(value as FactoryLanguage);
    },
    [setLanguage],
  );

  const handleLogout = React.useCallback(async () => {
    await logout();
    window.location.replace("/login");
  }, [logout]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {t("Skip to main content", "تخطَّ إلى المحتوى الرئيسي")}
      </a>
      <Sidebar
        collapsible="icon"
        side={isRtl ? "right" : "left"}
        dir={isRtl ? "rtl" : "ltr"}
        role="navigation"
        aria-label={primaryNavigationLabel}
      >
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <Link href="/dashboard" onClick={closeMobileSidebar}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
                    <Image
                      src="/Responsive-logo-light-mode.svg"
                      alt=""
                      width={20}
                      height={20}
                      className="dark:hidden"
                    />
                    <Image
                      src="/Responsive-logo-dark-mode.svg"
                      alt=""
                      width={20}
                      height={20}
                      className="hidden dark:block"
                    />
                  </span>
                  <span className="flex min-w-0 flex-col leading-none">
                    <span className="truncate text-sm font-semibold">Maharaja</span>
                    <span className="truncate text-xs text-sidebar-foreground/70">Factory OS</span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {visibleGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel
                data-current-section={activeNavigation.group === group}
                className="data-[current-section=true]:font-semibold data-[current-section=true]:text-sidebar-accent-foreground"
              >
                {t(group.labelKey)}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={activeNavigation.item === item}
                        tooltip={t(item.labelKey)}
                      >
                        <Link href={item.href} onClick={closeMobileSidebar}>
                          <item.icon />
                          <span>{t(item.labelKey)}</span>
                        </Link>
                      </SidebarMenuButton>
                      {badgeCount(item.badgeKind) > 0 ? (
                        <SidebarMenuBadge>{badgeCount(item.badgeKind)}</SidebarMenuBadge>
                      ) : null}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}

        </SidebarContent>

        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg">
                <Avatar size="sm">
                  <AvatarFallback className="text-xs font-semibold">{initials(user?.name)}</AvatarFallback>
                </Avatar>
                <span className="flex min-w-0 flex-col leading-none">
                  <span className="truncate text-sm font-medium">{user?.name}</span>
                  <span className="truncate text-xs capitalize text-sidebar-foreground/70">
                    {user?.role ? roleLabel(user.role, t) : ""}
                  </span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 min-w-0 items-center gap-2 border-b border-border/60 bg-background/90 px-3 backdrop-blur sm:px-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <SidebarTrigger className="shrink-0" />
            </TooltipTrigger>
            <TooltipContent>{t("Toggle sidebar", "تبديل الشريط الجانبي")}</TooltipContent>
          </Tooltip>
          <Separator orientation="vertical" className="hidden h-4 sm:block" />

          <Breadcrumb className="min-w-0 overflow-hidden">
            <BreadcrumbList className="flex-nowrap text-xs">
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={`${crumb.href}-${index}`}>
                  {index > 0 ? <BreadcrumbSeparator className="shrink-0" /> : null}
                  <BreadcrumbItem className="min-w-0">
                    {crumb.isLast ? (
                      <BreadcrumbPage className="truncate capitalize">{crumb.label}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink href={crumb.href} className="hidden truncate capitalize sm:inline">
                        {crumb.label}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex-1" />

          <OfflineIndicator />

          <div className="flex items-center gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-2 rounded-full px-2.5 text-muted-foreground"
                  aria-label={t("Select language", "اختر اللغة")}
                >
                  <Languages className="size-4" />
                  <span className="text-xs font-semibold">{currentLanguage.label}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align={isRtl ? "start" : "end"} className="w-48">
                <DropdownMenuLabel>{t("Language", "اللغة")}</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={language} onValueChange={handleLanguageChange}>
                  <DropdownMenuRadioItem value="en">
                    <span className="flex min-w-0 flex-col">
                      <span>{LANGUAGE_OPTIONS.en.label}</span>
                      <span className="text-xs text-muted-foreground">{LANGUAGE_OPTIONS.en.description}</span>
                    </span>
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="ar">
                    <span className="flex min-w-0 flex-col">
                      <span>{LANGUAGE_OPTIONS.ar.label}</span>
                      <span className="text-xs text-muted-foreground">{LANGUAGE_OPTIONS.ar.description}</span>
                    </span>
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="hidden items-center gap-1 sm:flex">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" onClick={toggleTheme} aria-label={t("Toggle theme", "تبديل المظهر")}>
                  {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("Toggle theme", "تبديل المظهر")}</TooltipContent>
            </Tooltip>
            <NotificationBell
              items={notificationItems}
              onMarkAllRead={markAllRead}
              heading={t("Notifications", "الإشعارات")}
              emptyLabel={t("No unread notifications.", "لا توجد إشعارات غير مقروءة.")}
              viewAllHref="/dashboard/notifications"
              viewAllLabel={t("View all", "عرض الكل")}
              markAllLabel={t("Mark all read", "تعليم الكل كمقروء")}
              ariaLabel={t("Notifications", "الإشعارات")}
              align="end"
            />
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={t("Open account menu", "فتح قائمة الحساب")}>
                      <Avatar size="sm">
                        <AvatarFallback className="text-xs font-semibold">{initials(user?.name)}</AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>{t("Account", "الحساب")}</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <span className="block truncate">{user?.name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">{user?.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                  <LogOut className="size-4" />
                  {t("Sign out", "تسجيل الخروج")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" className="shrink-0 sm:hidden" aria-label={t("Open page actions", "فتح إجراءات الصفحة")}>
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>{t("Page actions", "إجراءات الصفحة")}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>{t("Actions", "الإجراءات")}</DropdownMenuLabel>
              <DropdownMenuItem onClick={toggleTheme}>
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                {t("Toggle theme", "تبديل المظهر")}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/notifications">
                  {unreadNotificationCount > 0 ? (
                    <Badge className="size-5 p-0 text-[10px]">{unreadNotificationCount}</Badge>
                  ) : null}
                  {t("Notifications", "الإشعارات")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="size-4" />
                {t("Sign out", "تسجيل الخروج")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <div id="main-content" tabIndex={-1} className="min-w-0 flex-1 overflow-x-hidden outline-none">{children}</div>
      </SidebarInset>
    </>
  );
}
