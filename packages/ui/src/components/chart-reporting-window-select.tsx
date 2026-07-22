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
}: ChartReportingWindowSelectProps) {
  return (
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
  )
}

export { ChartReportingWindowSelect }
