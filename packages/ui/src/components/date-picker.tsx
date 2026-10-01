"use client"

import * as React from "react"
import { arSA, enUS } from "date-fns/locale"
import { CalendarDays } from "lucide-react"
import type { Matcher } from "react-day-picker"

import { Button } from "#components/button"
import { Calendar } from "#components/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover"
import { cn } from "#lib/utils"

export function parseDateValue(value: string): Date | undefined {
  if (!value) return undefined
  const [year, month, day] = value.split("-").map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

export function formatDateValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export type DatePickerProps = {
  value: string
  onChange(value: string): void
  placeholder: string
  calendarLabel?: string
  disabled?: boolean
  dir?: "ltr" | "rtl"
  minValue?: string
  maxValue?: string
  id?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  className?: string
}

/**
 * Design System date field backed by the shared shadcn Calendar.
 *
 * Values remain ISO `yyyy-MM-dd` strings for API stability while the calendar,
 * navigation, focus handling, bounds, and placement adapt to LTR and RTL.
 */
export function DatePicker({
  value,
  onChange,
  placeholder,
  calendarLabel,
  disabled,
  dir = "ltr",
  minValue,
  maxValue,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const selected = parseDateValue(value)
  const minDate = parseDateValue(minValue ?? "")
  const maxDate = parseDateValue(maxValue ?? "")
  const disabledDates: Matcher[] = []
  if (minDate) disabledDates.push({ before: minDate })
  if (maxDate) disabledDates.push({ after: maxDate })

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabel ? undefined : ariaLabelledBy}
          className={cn(
            "h-9 w-full justify-start gap-2 px-2.5 text-start font-normal",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate" dir="ltr">{value || placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        dir={dir}
        align={dir === "rtl" ? "end" : "start"}
        aria-label={calendarLabel ?? placeholder}
        className="w-auto p-0"
      >
        <Calendar
          mode="single"
          locale={dir === "rtl" ? arSA : enUS}
          selected={selected}
          defaultMonth={selected}
          disabled={disabledDates.length > 0 ? disabledDates : undefined}
          onSelect={(date) => {
            if (!date) return
            onChange(formatDateValue(date))
            setOpen(false)
          }}
          captionLayout="dropdown"
          endMonth={new Date(new Date().getFullYear() + 50, 11)}
        />
      </PopoverContent>
    </Popover>
  )
}
