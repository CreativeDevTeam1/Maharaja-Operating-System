"use client"

import * as React from "react"
import { CalendarRangeIcon } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/select"
import { cn } from "#lib/utils"
import { Input } from "#components/input"

export type ChartReportingWindowOption = Readonly<{
  value: string
  label: React.ReactNode
}>

type ChartReportingWindowSelectProps = {
  value: string
  onValueChange: (value: string) => void
  options: readonly ChartReportingWindowOption[]
  ariaLabel: string
  className?: string
  disabled?: boolean
  testId?: string
  customRange?: {
    value: string
    from: string
    to: string
    fromLabel: string
    toLabel: string
    onFromChange: (value: string) => void
    onToChange: (value: string) => void
  }
}

/**
 * Standard reporting-window control for analytics card headers.
 *
 * Keep this control in the card action slot so title alignment, RTL placement,
 * focus behavior, and responsive sizing stay consistent across applications.
 */
function ChartReportingWindowSelect({
  value,
  onValueChange,
  options,
  ariaLabel,
  className,
  disabled,
  testId,
  customRange,
}: ChartReportingWindowSelectProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger
        size="sm"
        aria-label={ariaLabel}
        data-slot="chart-reporting-window-select"
        data-testid={testId}
        className={cn("min-w-28 max-w-44 bg-card", className)}
      >
        <CalendarRangeIcon aria-hidden="true" className="text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" position="popper">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
    {customRange && value === customRange.value ? (
      <div className="flex min-w-0 flex-wrap items-center gap-2" data-slot="chart-custom-range">
        <Input
          type="date"
          className="h-8 w-36 text-xs"
          aria-label={customRange.fromLabel}
          value={customRange.from}
          max={customRange.to || undefined}
          onChange={(event) => customRange.onFromChange(event.target.value)}
        />
        <Input
          type="date"
          className="h-8 w-36 text-xs"
          aria-label={customRange.toLabel}
          value={customRange.to}
          min={customRange.from || undefined}
          onChange={(event) => customRange.onToChange(event.target.value)}
        />
      </div>
    ) : null}
    </div>
  )
}

export { ChartReportingWindowSelect }
