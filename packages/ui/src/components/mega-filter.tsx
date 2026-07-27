"use client"

import * as React from "react"
import { SlidersHorizontalIcon } from "lucide-react"

import { cn } from "#lib/utils"
import { Badge } from "#components/badge"
import { Button } from "#components/button"
import { useFieldControl } from "#components/field-control"
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover"

export type MegaFilterWidth = "full" | "content"

export type MegaFilterProps = {
  /** Localized trigger text and accessible name, e.g. "More filters". */
  label: string
  /** Number of advanced filters currently applied; shown as a badge. */
  activeCount?: number
  /** Localized label for the commit action. */
  applyLabel: string
  /** Localized label for the clear action. */
  resetLabel: string
  /** Commits the staged values. The panel closes afterwards. */
  onApply: () => void
  /** Clears the staged values. The panel stays open so the result is visible. */
  onReset: () => void
  /** Grouped `MegaFilterSection`s. */
  children: React.ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /**
   * Controls how the trigger participates in its parent layout. Mirrors the
   * shared `Select` width API so filter rows stay aligned.
   */
  width?: MegaFilterWidth
  size?: "sm" | "default"
  disabled?: boolean
  id?: string
  className?: string
  "data-testid"?: string
}

/**
 * Shared "mega filter" — one control that opens a Popover holding the advanced,
 * lower-frequency filters for a data set.
 *
 * Use it as the trailing control of a `CardHeaderFilters` row so a page keeps
 * only its high-frequency filters visible while remaining able to grow: new
 * dimensions go into a section here instead of adding another header control or
 * a page-level filter card.
 *
 * Values are staged by the caller and committed on `onApply`, so a large filter
 * set is applied once rather than re-querying on every keystroke.
 *
 * Logical properties keep it correct under both LTR and RTL.
 */
function MegaFilter({
  label,
  activeCount = 0,
  applyLabel,
  resetLabel,
  onApply,
  onReset,
  children,
  open,
  defaultOpen,
  onOpenChange,
  width = "full",
  size = "default",
  disabled,
  id,
  className,
  "data-testid": testId,
}: MegaFilterProps) {
  const field = useFieldControl()
  const controlId = id ?? field.controlId
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false)
  const isOpen = open ?? uncontrolledOpen

  function changeOpen(next: boolean) {
    if (open === undefined) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  return (
    <Popover open={isOpen} onOpenChange={changeOpen}>
      <PopoverTrigger
        data-slot="mega-filter-trigger"
        data-size={size}
        data-width={width}
        data-active-count={activeCount || undefined}
        data-testid={testId}
        id={controlId}
        disabled={disabled}
        // Prefer the wrapping field's visible label; fall back to our own name.
        aria-label={field.labelId ? undefined : label}
        aria-labelledby={field.labelId}
        className={cn(
          "flex min-w-0 items-center justify-between gap-1.5 rounded-md border border-input bg-transparent py-2 pe-2 ps-2.5 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 dark:bg-input/30 dark:hover:bg-input/50",
          width === "full" ? "w-full" : "w-fit",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <SlidersHorizontalIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate">{label}</span>
        </span>
        {activeCount > 0 ? (
          <Badge
            data-slot="mega-filter-count"
            variant="outline"
            className="h-5 min-w-5 shrink-0 justify-center px-1.5 font-mono text-[10px]"
          >
            {activeCount}
          </Badge>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        data-slot="mega-filter-content"
        size="md"
        // Always opens downward from the trigger. The max-height below is tied
        // to the space actually available under it, so the panel shrinks and
        // scrolls instead of flipping above the control.
        side="bottom"
        sideOffset={6}
        align="end"
        collisionPadding={16}
        sticky="always"
        className="max-h-[min(32rem,var(--radix-popover-content-available-height))] gap-0 overflow-hidden p-0"
      >
        <div
          data-slot="mega-filter-body"
          role="group"
          aria-label={label}
          className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4"
          tabIndex={0}
        >
          {children}
        </div>
        <div
          data-slot="mega-filter-actions"
          className="flex shrink-0 items-center justify-between gap-2 border-t border-border p-3"
        >
          <Button type="button" variant="ghost" size="sm" onClick={onReset}>
            {resetLabel}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onApply()
              changeOpen(false)
            }}
          >
            {applyLabel}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export type MegaFilterSectionProps = Omit<React.ComponentProps<"section">, "title"> & {
  title: React.ReactNode
  description?: React.ReactNode
  /** Field columns inside the section. Mobile is always single-column. */
  columns?: 1 | 2
}

/** Titled group of related filter fields inside the mega filter. */
function MegaFilterSection({
  title,
  description,
  columns = 2,
  children,
  className,
  ...props
}: MegaFilterSectionProps) {
  const titleId = React.useId()

  return (
    <section
      data-slot="mega-filter-section"
      aria-labelledby={titleId}
      className={cn("space-y-2", className)}
      {...props}
    >
      <div>
        <h3 id={titleId} className="text-xs font-semibold text-foreground">
          {title}
        </h3>
        {description ? (
          <p className="mt-0.5 text-[11px] text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div
        data-slot="mega-filter-fields"
        className={cn("grid min-w-0 gap-3", columns === 2 && "sm:grid-cols-2")}
      >
        {children}
      </div>
    </section>
  )
}

export { MegaFilter, MegaFilterSection }
