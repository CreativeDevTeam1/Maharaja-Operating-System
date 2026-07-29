"use client"

import * as React from "react"
import { AlertTriangleIcon, ChartNoAxesColumnIcon } from "lucide-react"

import {
  Card,
  CardContent,
  CardFooter,
  CardHeaderLayout,
} from "#components/card"
import { EmptyState } from "#components/empty-state"
import { ErrorState } from "#components/error-state"
import { Skeleton } from "#components/skeleton"
import {
  useAccessibilityMessages,
  useLanguagePreference,
} from "#providers/app-preferences-provider"
import { cn } from "#lib/utils"

export type ChartCardState = "ready" | "loading" | "empty" | "error"

type ChartCardProps = React.ComponentProps<typeof Card> & {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  value?: React.ReactNode
  detail?: React.ReactNode
  footer?: React.ReactNode
  state?: ChartCardState
  stateTitle?: string
  stateDescription?: React.ReactNode
  onRetry?: () => void
  retryLabel?: React.ReactNode
  contentClassName?: string
}

function ChartCard({
  title,
  description,
  action,
  value,
  detail,
  footer,
  state = "ready",
  stateTitle,
  stateDescription,
  onRetry,
  retryLabel,
  contentClassName,
  className,
  children,
  ...props
}: ChartCardProps) {
  // Callers pass translated `stateTitle`s; these are the fallbacks for the ones
  // that don't, and they have to follow the UI language like everything else.
  const messages = useAccessibilityMessages()

  return (
    <Card
      data-slot="chart-card"
      data-state={state}
      aria-busy={state === "loading" || undefined}
      className={cn("h-full", className)}
      {...props}
    >
      <CardHeaderLayout
        title={title}
        description={description}
        controls={action}
      />
      {(value || detail) && state === "ready" ? (
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-3 sm:px-4 lg:px-6">
          {value ? <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</p> : null}
          {detail ? <p className="text-xs text-muted-foreground">{detail}</p> : null}
        </div>
      ) : null}
      <CardContent className={cn("flex min-h-64 flex-1 flex-col", contentClassName)}>
        {state === "loading" ? (
          <div role="status" aria-label={typeof stateTitle === "string" ? stateTitle : messages.loadingChart} className="flex min-h-64 flex-1 flex-col gap-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="min-h-56 flex-1 w-full" />
          </div>
        ) : null}
        {state === "empty" ? (
          <EmptyState
            icon={ChartNoAxesColumnIcon}
            title={stateTitle ?? messages.noChartData}
            description={stateDescription}
            className="min-h-64 flex-1"
          />
        ) : null}
        {state === "error" ? (
          <ErrorState
            icon={AlertTriangleIcon}
            title={stateTitle ?? messages.chartUnavailable}
            description={stateDescription}
            onRetry={onRetry}
            retryLabel={retryLabel}
            className="min-h-64 flex-1"
          />
        ) : null}
        {state === "ready" ? children : null}
      </CardContent>
      {footer && state === "ready" ? (
        <CardFooter className="mt-auto text-xs text-muted-foreground">{footer}</CardFooter>
      ) : null}
    </Card>
  )
}

export type ChartDataTableColumn<Row> = {
  key: keyof Row
  header: React.ReactNode
  format?: (value: Row[keyof Row], row: Row) => React.ReactNode
}

type ChartDataTableProps<Row extends object> = {
  caption: React.ReactNode
  columns: ChartDataTableColumn<Row>[]
  rows: Row[]
  visible?: boolean
  className?: string
}

function ChartDataTable<Row extends object>({
  caption,
  columns,
  rows,
  visible = false,
  className,
}: ChartDataTableProps<Row>) {
  // Columns without a `format` are usually plain counts. `String(value)` would
  // print Latin digits next to Arabic headers, so numbers go through the
  // language-bound formatter and everything else falls through untouched.
  const { language } = useLanguagePreference()
  const numberFormat = React.useMemo(
    () => new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-EG"),
    [language]
  )

  return (
    <div className={cn(visible ? "overflow-x-auto" : "sr-only", className)}>
      <table className="w-full text-sm">
        <caption className={visible ? "mb-2 text-start font-medium" : undefined}>{caption}</caption>
        <thead>
          <tr className="border-b">
            {columns.map((column) => (
              <th key={String(column.key)} scope="col" className="px-2 py-1.5 text-start font-medium">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b last:border-0">
              {columns.map((column) => {
                const value = row[column.key]
                return (
                  <td key={String(column.key)} className="px-2 py-1.5 text-start tabular-nums">
                    {column.format
                      ? column.format(value, row)
                      : typeof value === "number"
                        ? numberFormat.format(value)
                        : String(value ?? "")}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export { ChartCard, ChartDataTable }
