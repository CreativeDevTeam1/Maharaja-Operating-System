"use client"

import * as React from "react"

import { cn } from "#lib/utils"
import { Checkbox } from "#components/checkbox"
import { useFieldControl } from "#components/field-control"
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover"
import { ChevronDownIcon } from "lucide-react"

export type FilterMultiSelectOption<TValue extends string = string> = {
  /** Stable value persisted in filter state. */
  value: TValue
  /** Localized option label. */
  label: string
  disabled?: boolean
}

export type FilterMultiSelectWidth = "full" | "content"

export type FilterMultiSelectProps<TValue extends string = string> = {
  /** Localized accessible name for the control, e.g. "Refinements". */
  label: string
  /** Localized summary shown when nothing is selected, e.g. "All requests". */
  placeholder: string
  options: readonly FilterMultiSelectOption<TValue>[]
  value: readonly TValue[]
  onValueChange: (value: TValue[]) => void
  /**
   * Localized summary for two or more selections, e.g. `(count) => "2 filters"`.
   * A single selection always shows that option's own label.
   */
  summaryLabel: (count: number) => string
  /** Localized label for the clear action. Omit to hide it. */
  clearLabel?: string
  /**
   * Controls how the trigger participates in its parent layout. Mirrors the
   * shared `Select` width API so filter rows stay aligned.
   */
  width?: FilterMultiSelectWidth
  size?: "sm" | "default"
  disabled?: boolean
  id?: string
  className?: string
  "data-testid"?: string
}

/**
 * Shared multi-select filter control.
 *
 * Replaces stacks of boolean toggles in filter bars with one labelled,
 * keyboard-navigable dropdown. Selections are independent and combinable, so
 * this is the approved pattern wherever a queue previously used several
 * "X only" switches.
 *
 * Logical properties keep it correct under both LTR and RTL.
 */
function FilterMultiSelect<TValue extends string = string>({
  label,
  placeholder,
  options,
  value,
  onValueChange,
  summaryLabel,
  clearLabel,
  width = "full",
  size = "default",
  disabled,
  id,
  className,
  "data-testid": testId,
}: FilterMultiSelectProps<TValue>) {
  const field = useFieldControl()
  const controlId = id ?? field.controlId
  const selected = React.useMemo(() => new Set(value), [value])
  const selectedCount = selected.size

  const summary =
    selectedCount === 0
      ? placeholder
      : selectedCount === 1
        ? (options.find((option) => selected.has(option.value))?.label ?? summaryLabel(selectedCount))
        : summaryLabel(selectedCount)

  function toggle(optionValue: TValue, checked: boolean) {
    onValueChange(
      checked
        ? [...options.filter((option) => option.value === optionValue || selected.has(option.value)).map((option) => option.value)]
        : value.filter((current) => current !== optionValue)
    )
  }

  return (
    <Popover>
      <PopoverTrigger
        data-slot="filter-multi-select-trigger"
        data-size={size}
        data-width={width}
        data-testid={testId}
        id={controlId}
        disabled={disabled}
        // Prefer the wrapping field's visible label; fall back to our own name
        // when the control is used bare (e.g. inside a card header).
        aria-label={field.labelId ? undefined : label}
        aria-labelledby={field.labelId}
        className={cn(
          "flex min-w-0 items-center justify-between gap-1.5 rounded-md border border-input bg-transparent py-2 pe-2 ps-2.5 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 dark:bg-input/30 dark:hover:bg-input/50",
          width === "full" ? "w-full" : "w-fit",
          className
        )}
      >
        <span className={cn("line-clamp-1 text-start", selectedCount === 0 && "text-muted-foreground")}>
          {summary}
        </span>
        <ChevronDownIcon className="pointer-events-none size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent
        data-slot="filter-multi-select-content"
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-56 gap-0 p-1"
      >
        <div role="group" aria-label={label} className="flex flex-col">
          {options.map((option) => (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-2 text-sm hover:bg-accent hover:text-accent-foreground has-[:focus-visible]:bg-accent has-[:focus-visible]:text-accent-foreground",
                option.disabled && "pointer-events-none opacity-50"
              )}
            >
              <Checkbox
                checked={selected.has(option.value)}
                disabled={option.disabled}
                onCheckedChange={(checked) => toggle(option.value, checked === true)}
              />
              <span className="min-w-0 flex-1">{option.label}</span>
            </label>
          ))}
        </div>
        {clearLabel && selectedCount > 0 ? (
          <>
            <div className="my-1 h-px bg-border" />
            <button
              type="button"
              data-slot="filter-multi-select-clear"
              className="rounded-sm px-2 py-2 text-start text-sm text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground"
              onClick={() => onValueChange([])}
            >
              {clearLabel}
            </button>
          </>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}

export { FilterMultiSelect }
