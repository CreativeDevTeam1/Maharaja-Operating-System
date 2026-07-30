"use client"

import * as React from "react"
import { MessageSquareText } from "lucide-react"

import { cn } from "#lib/utils"
import { DetailCard, DetailCardItem } from "#components/card"
import {
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "#components/sheet"

type NotificationDrawerContextItem = {
  icon: React.ElementType
  label: React.ReactNode
  value: React.ReactNode
  mono?: boolean
}

type NotificationDrawerContentProps = Omit<
  React.ComponentProps<typeof SheetContent>,
  "children"
> & {
  icon: React.ElementType
  iconClassName?: string
  eyebrow: React.ReactNode
  title: React.ReactNode
  description: React.ReactNode
  status?: React.ReactNode
  messageLabel: React.ReactNode
  message: React.ReactNode
  contextTitle: React.ReactNode
  contextDescription?: React.ReactNode
  contextItems: NotificationDrawerContextItem[]
  primaryAction: React.ReactNode
  secondaryAction: React.ReactNode
}

/**
 * Canonical notification-details composition for product drawers. Applications
 * provide localized content and actions; the Design System owns hierarchy,
 * scrolling, spacing, logical direction, and the persistent CTA layout.
 */
function NotificationDrawerContent({
  icon: Icon,
  iconClassName,
  eyebrow,
  title,
  description,
  status,
  messageLabel,
  message,
  contextTitle,
  contextDescription,
  contextItems,
  primaryAction,
  secondaryAction,
  className,
  side = "end",
  ...props
}: NotificationDrawerContentProps) {
  return (
    <SheetContent
      side={side}
      className={cn(
        "w-full gap-0 overflow-hidden data-[side=left]:sm:w-full data-[side=right]:sm:w-full data-[side=left]:sm:max-w-2xl data-[side=right]:sm:max-w-2xl",
        className,
      )}
      data-notification-drawer
      {...props}
    >
      <SheetHeader className="gap-0 border-b border-border bg-muted/20 p-5 pe-14 sm:p-6 sm:pe-16">
        <div className="flex items-start gap-3.5">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl ring-1",
              iconClassName,
            )}
          >
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-medium text-muted-foreground">{eyebrow}</p>
            <SheetTitle className="text-base leading-6 sm:text-lg">{title}</SheetTitle>
            <SheetDescription className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-[11px]">
              {description}
            </SheetDescription>
            {status ? <div className="mt-3 flex flex-wrap items-center gap-2">{status}</div> : null}
          </div>
        </div>
      </SheetHeader>

      <SheetBody className="space-y-6 p-4 sm:p-6" data-notification-detail-content>
        <section aria-labelledby="notification-drawer-message">
          <DetailCard className="overflow-hidden border-border">
            <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-4 py-3">
              <MessageSquareText className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 id="notification-drawer-message" className="text-sm font-semibold">
                {messageLabel}
              </h2>
            </div>
            <div className="p-4 text-sm leading-6 text-foreground sm:p-5">{message}</div>
          </DetailCard>
        </section>

        <section aria-labelledby="notification-drawer-context">
          <div>
            <h2 id="notification-drawer-context" className="text-sm font-semibold">
              {contextTitle}
            </h2>
            {contextDescription ? (
              <p className="mt-1 text-xs text-muted-foreground">{contextDescription}</p>
            ) : null}
          </div>

          <dl className="relative mt-3 space-y-3 before:absolute before:bottom-6 before:start-7 before:top-6 before:w-px before:bg-border">
            {contextItems.map((item, index) => (
              <DetailCardItem
                key={index}
                icon={item.icon}
                label={item.label}
                value={item.value}
                valueClassName={cn("truncate", item.mono && "font-mono text-xs")}
              />
            ))}
          </dl>
        </section>
      </SheetBody>

      <SheetFooter
        layout="stacked"
        className="border-t border-border bg-background/95 p-4 supports-backdrop-filter:backdrop-blur-sm sm:p-5"
        data-notification-actions
      >
        {primaryAction}
        {secondaryAction}
      </SheetFooter>
    </SheetContent>
  )
}

export { NotificationDrawerContent }
export type { NotificationDrawerContentProps, NotificationDrawerContextItem }
