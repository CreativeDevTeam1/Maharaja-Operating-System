"use client"

import * as React from "react"
import {
  BellIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  ExternalLinkIcon,
  InfoIcon,
  ShieldAlertIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Button } from "#components/button"
import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

type NotificationKind = "info" | "success" | "warning" | "urgent"

type NotificationItem = {
  id: string
  kind: NotificationKind
  title: React.ReactNode
  message?: React.ReactNode
  time: React.ReactNode
  unread?: boolean
  priority?: "Critical" | "High" | "Normal" | "Low"
  priorityLabel?: React.ReactNode
  href?: string
  onView?: () => void
}

type NotificationDropdownProps = React.ComponentProps<"div"> & {
  items: NotificationItem[]
  heading?: React.ReactNode
  emptyLabel?: React.ReactNode
  viewAllHref?: string
  viewAllLabel?: React.ReactNode
  onMarkAllRead?: () => void
  markAllLabel?: React.ReactNode
  maxItems?: number
}

const kindIcon: Record<NotificationKind, React.ElementType> = {
  info: InfoIcon,
  success: CheckCircle2Icon,
  warning: TriangleAlertIcon,
  urgent: ShieldAlertIcon,
}

const kindClass: Record<NotificationKind, string> = {
  info: "bg-info/10 text-info-foreground dark:text-info-foreground ring-info/20",
  success: "bg-success/10 text-success-foreground dark:text-success-foreground ring-success/20",
  warning: "bg-warning/10 text-warning-foreground dark:text-warning-foreground ring-warning/20",
  urgent: "bg-danger/10 text-danger-foreground dark:text-danger-foreground ring-danger/20",
}

const priorityClass = {
  Critical: "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground",
  High: "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground",
  Normal: "border-border bg-muted text-muted-foreground",
  Low: "border-border bg-muted text-muted-foreground",
}

function NotificationDropdown({
  items,
  heading,
  emptyLabel,
  viewAllHref,
  viewAllLabel,
  onMarkAllRead,
  markAllLabel,
  maxItems = 6,
  className,
  ...props
}: NotificationDropdownProps) {
  const visible = items.slice(0, maxItems)
  const unreadCount = items.filter((item) => item.unread).length
  const messages = useAccessibilityMessages()

  return (
    <div
      data-slot="notification-dropdown"
      className={cn(
        "w-[min(20rem,calc(100vw-2rem))] rounded-md border border-border bg-popover text-popover-foreground shadow-md",
        className,
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
        <div className="flex items-center gap-2">
          <BellIcon className="size-4 text-muted-foreground" />
          <p className="text-sm font-semibold">{heading ?? messages.notifications}</p>
          {unreadCount > 0 && (
            <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary">
              {unreadCount}
            </span>
          )}
        </div>
        {onMarkAllRead && unreadCount > 0 && (
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={onMarkAllRead}
          >
            {markAllLabel ?? messages.markAllRead}
          </button>
        )}
      </div>

      <div className="max-h-96 overflow-auto" role="status" aria-live="polite" aria-atomic="false">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1 px-4 py-8 text-center">
            <CheckCircle2Icon className="size-6 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">{emptyLabel ?? messages.caughtUp}</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {visible.map((item) => {
              const Icon = kindIcon[item.kind]
              const body = (
                <div
                  className={cn(
                    "group flex items-start gap-2.5 px-3 py-2.5 transition-colors hover:bg-muted/40",
                    item.unread && "bg-info/[0.04]",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md ring-1",
                      kindClass[item.kind],
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className={cn("truncate text-sm", item.unread ? "font-semibold text-foreground" : "text-foreground/90")}>
                        {item.title}
                      </p>
                      {item.priority && item.priority !== "Normal" && item.priority !== "Low" && (
                        <span
                          className={cn(
                            "rounded-full border px-1.5 text-[9px] font-semibold leading-4",
                            priorityClass[item.priority],
                          )}
                        >
                          {item.priorityLabel ?? item.priority}
                        </span>
                      )}
                      {item.unread && <span className="size-1.5 shrink-0 rounded-full bg-info" aria-hidden />}
                    </div>
                    {item.message && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.message}</p>
                    )}
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground">{item.time}</p>
                  </div>
                  <ChevronRightIcon className="mt-1 size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              )

              if (item.href) {
                return (
                  <li key={item.id}>
                    <a href={item.href} className="block">
                      {body}
                    </a>
                  </li>
                )
              }

              return (
                <li key={item.id}>
                  <button type="button" className="block w-full text-start" onClick={item.onView}>
                    {body}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {viewAllHref && (
        <div className="border-t border-border p-2">
          <Button variant="ghost" size="sm" className="w-full justify-center gap-1.5" asChild>
            <a href={viewAllHref}>
              <ExternalLinkIcon className="size-3.5" />
              {viewAllLabel ?? messages.viewAll}
            </a>
          </Button>
        </div>
      )}
    </div>
  )
}

export { NotificationDropdown }
export type { NotificationItem, NotificationKind, NotificationDropdownProps }
