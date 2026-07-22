"use client"

import * as React from "react"
import { XIcon } from "lucide-react"

import { Button } from "#components/button"
import {
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
} from "#components/popover"
import { cn } from "#lib/utils"

type WorkflowPopoverContentProps = Omit<
  React.ComponentProps<typeof PopoverContent>,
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
 * Shared shell for contextual, multi-step editing workflows.
 *
 * The shell standardizes accessible naming, responsive sizing, scrolling,
 * hierarchy, and dismissal while callers retain their existing form and
 * business logic. Render it inside the shared Popover root.
 */
function WorkflowPopoverContent({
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
}: WorkflowPopoverContentProps) {
  const titleId = React.useId()
  const descriptionId = React.useId()

  return (
    <PopoverContent
      size={size}
      role="dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        "relative max-h-[var(--radix-popover-content-available-height)] gap-0 overflow-hidden rounded-xl p-0",
        className,
      )}
      {...props}
    >
      <PopoverHeader className="shrink-0 items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 pe-14 text-start sm:px-5 sm:py-4 sm:pe-16">
        <PopoverTitle id={titleId} className="text-base font-semibold leading-tight">
          {title}
        </PopoverTitle>
        {description ? (
          <PopoverDescription id={descriptionId} className="max-w-3xl text-xs leading-relaxed">
            {description}
          </PopoverDescription>
        ) : null}
      </PopoverHeader>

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
        data-slot="workflow-popover-body"
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 lg:p-5",
          bodyClassName,
        )}
        tabIndex={0}
      >
        {children}
      </div>
    </PopoverContent>
  )
}

export { WorkflowPopoverContent }
export type { WorkflowPopoverContentProps }
