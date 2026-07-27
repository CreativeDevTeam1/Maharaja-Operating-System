"use client"

import * as React from "react"
import { XIcon } from "lucide-react"

import { Button } from "#components/button"
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "#components/dialog"
import { cn } from "#lib/utils"

type WorkflowDialogContentProps = Omit<
  React.ComponentProps<typeof DialogContent>,
  "title"
> & {
  title: React.ReactNode
  description?: React.ReactNode
  closeLabel: string
  onClose: () => void
  closeDisabled?: boolean
  bodyClassName?: string
}

/**
 * Shared shell for multi-step and multi-field editing workflows.
 *
 * Built on the shared Dialog so the workflow is centered, traps focus, and
 * blocks the background while it is open. The shell standardizes accessible
 * naming, responsive sizing, scrolling, hierarchy, and dismissal while callers
 * retain their existing form and business logic.
 *
 * `onClose` is invoked by the close button; callers keep ownership of the open
 * state so in-progress work can be guarded before dismissal.
 */
function WorkflowDialogContent({
  title,
  description,
  closeLabel,
  onClose,
  closeDisabled = false,
  bodyClassName,
  children,
  className,
  size = "xl",
  ...props
}: WorkflowDialogContentProps) {
  return (
    <DialogContent
      size={size}
      className={cn(
        // Header stays put while only the body scrolls.
        "grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:p-0",
        className,
      )}
      // The close button is guarded by business rules, so dismissal must route
      // through it rather than Radix's implicit outside-press handling.
      onInteractOutside={(event) => {
        if (closeDisabled) event.preventDefault()
      }}
      onEscapeKeyDown={(event) => {
        if (closeDisabled) event.preventDefault()
      }}
      {...props}
    >
      <DialogHeader className="shrink-0 flex-col items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 pe-14 text-start sm:px-5 sm:py-4 sm:pe-16">
        <DialogTitle className="font-heading text-base font-semibold leading-tight">
          {title}
        </DialogTitle>
        {description ? (
          <DialogDescription className="max-w-3xl text-xs leading-relaxed">
            {description}
          </DialogDescription>
        ) : (
          <DialogDescription className="sr-only">{title}</DialogDescription>
        )}
      </DialogHeader>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute end-3 top-2.5 z-10 sm:top-3"
        disabled={closeDisabled}
        aria-label={closeLabel}
        onClick={onClose}
      >
        <XIcon aria-hidden="true" />
      </Button>

      <div
        data-slot="workflow-dialog-body"
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 lg:p-5",
          bodyClassName,
        )}
        tabIndex={0}
      >
        {children}
      </div>
    </DialogContent>
  )
}

export { WorkflowDialogContent }
export type { WorkflowDialogContentProps }
