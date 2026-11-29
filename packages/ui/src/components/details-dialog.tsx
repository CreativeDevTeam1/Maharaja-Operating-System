"use client"

import * as React from "react"
import { AlertTriangleIcon, InboxIcon, XIcon } from "lucide-react"

import { Button } from "#components/button"
import {
  DetailCard,
  type DetailCardItemProps,
} from "#components/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "#components/dialog"
import { Spinner } from "#components/spinner"
import { cn } from "#lib/utils"

type DetailsDialogContentProps = Omit<
  React.ComponentProps<typeof DialogContent>,
  "title"
> & {
  title: React.ReactNode
  description?: React.ReactNode
  closeLabel: string
  footer?: React.ReactNode
}

type ViewDetailsDialogProps = Omit<
  DetailsDialogContentProps,
  | "aria-describedby"
  | "aria-labelledby"
  | "asChild"
  | "children"
  | "className"
  | "data-view-details-dialog"
  | "forceMount"
  | "onCloseAutoFocus"
  | "onEscapeKeyDown"
  | "onFocusOutside"
  | "onInteractOutside"
  | "onOpenAutoFocus"
  | "onPointerDownOutside"
  | "role"
> & {
  trigger: React.ReactElement
  children: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

type DetailsDialogStateProps = React.ComponentProps<"div"> & {
  state: "loading" | "empty" | "error"
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}

/**
 * Standard content shell for record "View details" modals.
 *
 * Built on the shared Dialog so every detail view is centered, focus-trapped,
 * and blocks the background. The shell owns responsive sizing, accessible
 * naming, internal scrolling, and the explicit close action; callers supply
 * record fields via DetailsDialogGrid/DetailsDialogSection.
 */
function DetailsDialogContent({
  title,
  description,
  closeLabel,
  footer,
  children,
  className,
  // Wide by default: fields run side by side like a spreadsheet row.
  size = "xl",
  ...props
}: DetailsDialogContentProps) {
  return (
    <DialogContent
      size={size}
      className={cn(
        // Header and footer stay put while only the body scrolls.
        "grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:p-0",
        footer && "grid-rows-[auto_minmax(0,1fr)_auto]",
        className,
      )}
      {...props}
    >
      <DialogHeader className="shrink-0 flex-col items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 pe-14 text-start">
        <DialogTitle className="font-heading text-base font-semibold leading-tight">
          {title}
        </DialogTitle>
        {description ? (
          <DialogDescription className="break-all text-xs">
            {description}
          </DialogDescription>
        ) : (
          // Radix warns without a description; keep the modal named either way.
          <DialogDescription className="sr-only">{title}</DialogDescription>
        )}
      </DialogHeader>

      <DialogClose asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="absolute end-3 top-2.5 z-10"
          aria-label={closeLabel}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </DialogClose>

      <div
        data-slot="details-dialog-body"
        className="min-h-0 overflow-y-auto overscroll-contain p-4"
        tabIndex={0}
      >
        {children}
      </div>

      {footer ? (
        <div data-slot="details-dialog-footer" className="shrink-0 border-t border-border p-4">
          {footer}
        </div>
      ) : null}
    </DialogContent>
  )
}

/**
 * Platform-level record View interaction. The shared composition owns
 * modality, dismissal, focus trapping and restoration, sizing, and the detail
 * shell, so every module's View action behaves identically.
 */
function ViewDetailsDialog({
  trigger,
  children,
  open,
  defaultOpen,
  onOpenChange,
  ...contentProps
}: ViewDetailsDialogProps) {
  return (
    <Dialog open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild data-view-details-trigger="">
        {trigger}
      </DialogTrigger>
      <DetailsDialogContent {...contentProps} data-view-details-dialog="">
        {children}
      </DetailsDialogContent>
    </Dialog>
  )
}

function DetailsDialogState({
  state,
  title,
  description,
  action,
  className,
  ...props
}: DetailsDialogStateProps) {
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

/**
 * Record fields as one spreadsheet-style strip: a muted label band over each value, cells
 * running side by side and wrapping. Factory staff read these like a row in Excel, not a
 * stack of cards.
 */
function DetailsDialogGrid({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="details-dialog-grid"
      className={cn("flex flex-wrap overflow-hidden rounded-xl border border-border bg-card", className)}
      {...props}
    />
  )
}

type DetailsDialogItemProps = DetailCardItemProps & {
  wide?: boolean
}

function DetailsDialogItem({
  icon: Icon,
  iconClassName,
  label,
  value,
  wide = false,
  className,
  valueClassName,
  ...props
}: DetailsDialogItemProps) {
  return (
    <div
      data-slot="details-dialog-item"
      // The negative margins tuck each cell's end/bottom rule under the frame's own border,
      // so wrapped rows never show a doubled line at the edge.
      className={cn(
        "-me-px -mb-px flex min-w-0 grow basis-40 flex-col border-e border-b border-border",
        wide && "basis-full",
        className,
      )}
      {...props}
    >
      <dt className="flex items-center gap-1.5 border-b border-border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
        {Icon ? <Icon className={cn("size-3.5 shrink-0", iconClassName)} aria-hidden="true" /> : null}
        {label}
      </dt>
      <dd className={cn("min-w-0 break-words px-3 py-2 text-sm font-medium text-foreground", valueClassName)}>
        {value}
      </dd>
    </div>
  )
}

type DetailsDialogSectionProps = Omit<React.ComponentProps<"section">, "title"> & {
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ElementType
}

function DetailsDialogSection({
  title,
  description,
  icon: Icon,
  children,
  className,
  ...props
}: DetailsDialogSectionProps) {
  const titleId = React.useId()

  return (
    <section
      data-slot="details-dialog-section"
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
  ViewDetailsDialog,
  DetailsDialogGrid,
  DetailsDialogItem,
  DetailsDialogSection,
  DetailsDialogState,
}
export type {
  ViewDetailsDialogProps,
  DetailsDialogItemProps,
  DetailsDialogSectionProps,
  DetailsDialogStateProps,
}
