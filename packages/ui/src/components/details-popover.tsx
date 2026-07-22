"use client"

import * as React from "react"
import { AlertTriangleIcon, InboxIcon, XIcon } from "lucide-react"

import { Button } from "#components/button"
import {
  DetailCard,
  DetailCardItem,
  type DetailCardItemProps,
} from "#components/card"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "#components/popover"
import { Spinner } from "#components/spinner"
import { cn } from "#lib/utils"

type DetailsPopoverContentProps = Omit<
  React.ComponentProps<typeof PopoverContent>,
  "title"
> & {
  title: React.ReactNode
  description?: React.ReactNode
  closeLabel: string
  footer?: React.ReactNode
}

type ViewDetailsPopoverProps = Omit<DetailsPopoverContentProps, "children"> & {
  trigger: React.ReactElement
  children: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  modal?: boolean
}

type DetailsPopoverStateProps = React.ComponentProps<"div"> & {
  state: "loading" | "empty" | "error"
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}

/**
 * Standard content shell for contextual "View details" interactions.
 *
 * Render it inside the shared Popover root and keep record-specific fields in
 * DetailsPopoverGrid/DetailsPopoverSection. The shell owns responsive sizing,
 * accessible naming, scrolling, and the explicit close action.
 */
function DetailsPopoverContent({
  title,
  description,
  closeLabel,
  footer,
  children,
  className,
  ...props
}: DetailsPopoverContentProps) {
  const titleId = React.useId()
  const descriptionId = React.useId()

  return (
    <PopoverContent
      size="lg"
      role="dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        "relative max-h-[min(36rem,calc(100dvh-2rem))] gap-0 overflow-hidden rounded-xl p-0",
        className,
      )}
      {...props}
    >
      <PopoverHeader className="shrink-0 items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 pe-14 text-start">
        <PopoverTitle id={titleId} className="text-base font-semibold leading-tight">
          {title}
        </PopoverTitle>
        {description ? (
          <PopoverDescription id={descriptionId} className="break-all text-xs">
            {description}
          </PopoverDescription>
        ) : null}
      </PopoverHeader>

      <PopoverClose asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="absolute end-3 top-2.5 z-10"
          aria-label={closeLabel}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </PopoverClose>

      <div data-slot="details-popover-body" className="min-h-0 overflow-y-auto overscroll-contain p-4" tabIndex={0}>
        {children}
      </div>

      {footer ? (
        <div data-slot="details-popover-footer" className="shrink-0 border-t border-border p-4">
          {footer}
        </div>
      ) : null}
    </PopoverContent>
  )
}

/**
 * Platform-level record View interaction. The shared composition owns
 * anchoring, dismissal, focus restoration, sizing, and the detail shell.
 */
function ViewDetailsPopover({
  trigger,
  children,
  open,
  defaultOpen,
  onOpenChange,
  modal = true,
  ...contentProps
}: ViewDetailsPopoverProps) {
  return (
    <Popover
      modal={modal}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
    >
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <DetailsPopoverContent data-view-details-popover="" {...contentProps}>
        {children}
      </DetailsPopoverContent>
    </Popover>
  )
}

function DetailsPopoverState({
  state,
  title,
  description,
  action,
  className,
  ...props
}: DetailsPopoverStateProps) {
  const Icon = state === "loading" ? Spinner : state === "empty" ? InboxIcon : AlertTriangleIcon

  return (
    <DetailCard
      role={state === "error" ? "alert" : "status"}
      aria-live={state === "loading" ? "polite" : undefined}
      aria-busy={state === "loading"}
      data-state={state}
      className={cn(
        "flex min-h-48 flex-col items-center justify-center gap-2 border-border p-6 text-center",
        state === "error" && "border-danger/30 bg-danger/[0.04]",
        className,
      )}
      {...props}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "size-5 text-muted-foreground",
          state === "error" && "text-danger-foreground",
        )}
      />
      <p className={cn("font-medium text-foreground", state === "error" && "text-danger-foreground")}>{title}</p>
      {description ? <p className="max-w-sm text-xs text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </DetailCard>
  )
}

function DetailsPopoverGrid({
  className,
  ...props
}: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="details-popover-grid"
      className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", className)}
      {...props}
    />
  )
}

type DetailsPopoverItemProps = DetailCardItemProps & {
  wide?: boolean
}

function DetailsPopoverItem({
  label,
  value,
  wide = false,
  className,
  valueClassName,
  ...props
}: DetailsPopoverItemProps) {
  return (
    <DetailCardItem
      data-slot="details-popover-item"
      label={label}
      value={value}
      valueClassName={valueClassName}
      className={cn(
        wide && "sm:col-span-2",
        className,
      )}
      {...props}
    />
  )
}

type DetailsPopoverSectionProps = Omit<React.ComponentProps<"section">, "title"> & {
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ElementType
}

function DetailsPopoverSection({
  title,
  description,
  icon: Icon,
  children,
  className,
  ...props
}: DetailsPopoverSectionProps) {
  const titleId = React.useId()

  return (
    <section
      data-slot="details-popover-section"
      aria-labelledby={titleId}
      className={cn("mt-5 space-y-3", className)}
      {...props}
    >
      <div>
        <h3 id={titleId} className="flex items-center gap-2 text-sm font-semibold text-foreground">
          {Icon ? <Icon className="size-4 text-muted-foreground" aria-hidden="true" /> : null}
          {title}
        </h3>
        {description ? (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

export {
  ViewDetailsPopover,
  DetailsPopoverContent,
  DetailsPopoverGrid,
  DetailsPopoverItem,
  DetailsPopoverSection,
  DetailsPopoverState,
}
export type {
  ViewDetailsPopoverProps,
  DetailsPopoverContentProps,
  DetailsPopoverItemProps,
  DetailsPopoverSectionProps,
  DetailsPopoverStateProps,
}
