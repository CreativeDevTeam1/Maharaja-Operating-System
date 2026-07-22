"use client"

import * as React from "react"

import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

type TableLayout = "fixed" | "content"
type TableStickySide = "start" | "end"

type TableProps = React.ComponentProps<"table"> & {
  /**
   * `fixed` is the Design System default for data tables. It reserves the
   * standard viewport height so row-count and async-state changes cannot move
   * pagination or surrounding content. Use `content` only for genuinely
   * inline, non-card tabular content.
   */
  layout?: TableLayout
  /** Classes applied to the scroll viewport rather than the `<table>`. */
  containerClassName?: string
  /** Accessible name for the keyboard-scrollable viewport. */
  scrollLabel?: string
}

function Table({
  className,
  containerClassName,
  dir,
  layout = "fixed",
  scrollLabel,
  ...props
}: TableProps) {
  const messages = useAccessibilityMessages()

  return (
    <div
      data-slot="table-container"
      data-layout={layout}
      className={cn(
        "relative w-full min-w-0 max-w-full overflow-auto overscroll-contain [scrollbar-gutter:stable] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50",
        layout === "fixed" && "h-[var(--table-card-viewport-height)]",
        containerClassName,
      )}
      dir={dir}
      tabIndex={0}
      role="region"
      aria-label={scrollLabel ?? messages.scrollableDataTable}
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        dir={dir}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn(
        "sticky top-0 z-20 bg-card [&_tr]:border-b [&_tr]:bg-card",
        className,
      )}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "group/table-row border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

type TableHeadProps = React.ComponentProps<"th"> & {
  /** Pin this column to a logical edge of the horizontal table viewport. */
  sticky?: TableStickySide
}

function TableHead({ className, sticky, ...props }: TableHeadProps) {
  return (
    <th
      data-slot="table-head"
      data-sticky={sticky}
      className={cn(
        "h-9 px-2 sm:h-10 sm:px-2.5 lg:h-12 lg:px-3 text-start align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pe-0",
        sticky === "start" && "sticky start-0 z-30 border-e border-border bg-card",
        sticky === "end" && "sticky end-0 z-30 border-s border-border bg-card",
        className
      )}
      {...props}
    />
  )
}

type TableCellProps = React.ComponentProps<"td"> & {
  /** Pin this column to a logical edge of the horizontal table viewport. */
  sticky?: TableStickySide
}

function TableCell({ className, sticky, ...props }: TableCellProps) {
  return (
    <td
      data-slot="table-cell"
      data-sticky={sticky}
      className={cn(
        "px-2 py-2.5 sm:px-2.5 sm:py-3 lg:px-3 lg:py-4 text-start align-middle whitespace-nowrap [&:has([role=checkbox])]:pe-0",
        sticky === "start" && "sticky start-0 z-10 border-e border-border bg-card transition-colors group-hover/table-row:bg-muted/50",
        sticky === "end" && "sticky end-0 z-10 border-s border-border bg-card transition-colors group-hover/table-row:bg-muted/50",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

type TableStateRowProps = Omit<React.ComponentProps<typeof TableRow>, "children"> & {
  colSpan: number
  state?: "empty" | "loading" | "error"
  children: React.ReactNode
  cellClassName?: string
}

/**
 * Stable empty/loading/error row for a fixed table viewport. The state fills
 * the body below the sticky header without changing the table-card geometry.
 */
function TableStateRow({
  colSpan,
  state = "empty",
  children,
  className,
  cellClassName,
  ...props
}: TableStateRowProps) {
  return (
    <TableRow
      data-slot="table-state-row"
      data-state={state}
      className={cn("hover:bg-transparent", className)}
      {...props}
    >
      <TableCell
        colSpan={colSpan}
        className={cn(
          "h-[calc(var(--table-card-viewport-height)-var(--table-header-height))] whitespace-normal p-6 text-center align-middle text-sm text-muted-foreground",
          state === "error" && "text-danger-foreground",
          cellClassName,
        )}
      >
        <div
          role={state === "error" ? "alert" : "status"}
          aria-live={state === "loading" ? "polite" : undefined}
          aria-atomic="true"
          className="mx-auto max-w-md"
        >
          {children}
        </div>
      </TableCell>
    </TableRow>
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  TableStateRow,
}
export type { TableCellProps, TableHeadProps, TableLayout, TableProps, TableStateRowProps, TableStickySide }
