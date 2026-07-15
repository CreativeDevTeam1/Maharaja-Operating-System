"use client"

import * as React from "react"
import { BellIcon } from "lucide-react"
import { Button } from "#components/button"
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover"
import { UnreadBadge } from "#components/unread-badge"
import {
  NotificationDropdown,
  type NotificationDropdownProps,
  type NotificationItem,
} from "#components/notification-dropdown"
import { cn } from "#lib/utils"

type NotificationBellProps = Omit<NotificationDropdownProps, "items" | "className"> & {
  items: NotificationItem[]
  buttonClassName?: string
  iconClassName?: string
  ariaLabel?: string
  align?: "start" | "center" | "end"
  contentClassName?: string
}

function NotificationBell({
  items,
  buttonClassName,
  iconClassName,
  ariaLabel = "Notifications",
  align = "end",
  contentClassName,
  ...dropdownProps
}: NotificationBellProps) {
  const unreadCount = items.filter((item) => item.unread).length

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={ariaLabel}
          className={cn("relative size-8 rounded-full text-muted-foreground", buttonClassName)}
        >
          <BellIcon className={cn("size-4", iconClassName)} />
          {unreadCount > 0 && (
            <UnreadBadge
              count={unreadCount}
              tone="danger"
              className="absolute -top-0.5 -end-0.5 size-4 leading-4 ring-2 ring-background"
            />
          )}
          <span className="sr-only" role="status" aria-live="polite">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}` : ""}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align={align} className={cn("w-80 p-0", contentClassName)}>
        <NotificationDropdown items={items} {...dropdownProps} />
      </PopoverContent>
    </Popover>
  )
}

export { NotificationBell }
export type { NotificationBellProps }
