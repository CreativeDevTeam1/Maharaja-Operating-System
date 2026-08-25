"use client"

import * as React from "react"

import { EllipsisVerticalIcon, PrinterIcon } from "lucide-react"

import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"
import { useIsMobile } from "#hooks/use-mobile"
import { Button, IconButton, type IconButtonProps } from "./button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "./popover"

type TableLayout = "fixed" | "content"
type TableStickySide = "start" | "end"
type TableActionAlign = "start" | "center" | "end"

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
  /** Tables are printable by default; disable only for non-record layout tables. */
  printable?: boolean
}

function Table({
  className,
  containerClassName,
  dir,
  layout = "fixed",
  printable = true,
  scrollLabel,
  ...props
}: TableProps) {
  const messages = useAccessibilityMessages()

  function printTable(event: React.MouseEvent<HTMLButtonElement>) {
    const tableFrame = event.currentTarget.closest<HTMLElement>("[data-print-table]")
    if (!tableFrame) return

    document.querySelectorAll("[data-print-table-target]").forEach((element) => {
      element.removeAttribute("data-print-table-target")
    })
    const title = tableFrame.closest("[data-slot='card'], [role='region']")?.querySelector("h2, h3")?.textContent?.trim() || messages.printTable
    tableFrame.dataset.printTitle = title
    tableFrame.setAttribute("data-print-table-target", "")
    document.body.classList.add("printing-data-table")

    const cleanup = () => {
      document.body.classList.remove("printing-data-table")
      tableFrame.removeAttribute("data-print-table-target")
      window.removeEventListener("afterprint", cleanup)
    }
    window.addEventListener("afterprint", cleanup, { once: true })
    try {
      window.print()
    } catch {
      cleanup()
    }
  }

  return (
    <div data-slot="table-frame" data-print-table="" className="min-w-0 max-w-full">
      {printable ? (
        <div data-print-table-toolbar="" className="flex justify-end border-b border-border px-3 py-2 print:hidden">
          <Button type="button" variant="outline" size="sm" onClick={printTable}>
            <PrinterIcon aria-hidden="true" className="size-3.5" />
            {messages.printTable}
          </Button>
        </div>
      ) : null}
      <div
        data-slot="table-container"
        data-layout={layout}
        className={cn(
          "relative w-full min-w-0 max-w-full overflow-auto [scrollbar-gutter:stable] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50",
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
        "group/table-row border-b [--table-row-hover-surface:var(--table-row-hover-background)] [--table-row-surface:var(--table-row-background)] bg-[var(--table-row-surface)] !opacity-100 transition-colors hover:[--table-row-surface:var(--table-row-hover-surface)] has-aria-expanded:[--table-row-surface:var(--table-row-hover-surface)] data-[state=selected]:[--table-row-surface:var(--table-row-selected-background)]",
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
      data-sticky-surface={sticky ? "opaque" : undefined}
      className={cn(
        "h-9 px-2 sm:h-10 sm:px-2.5 lg:h-12 lg:px-3 text-start align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pe-0",
        sticky === "start" && "sticky start-0 z-30 isolate border-e border-border !bg-card bg-clip-padding",
        sticky === "end" && "sticky end-0 z-30 isolate border-s border-border !bg-card bg-clip-padding",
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

function TableCell({ className, sticky, children, ...props }: TableCellProps) {
  // Numeric/code cells (`font-mono` on the cell) keep the document direction
  // on the <td> so logical alignment and padding mirror correctly in RTL,
  // while an inner <bdi> isolates the value so digit and segment order stays
  // readable (IDs, dates, phones) regardless of the surrounding direction.
  const isolateContent = className?.includes("font-mono") ?? false
  return (
    <td
      data-slot="table-cell"
      data-sticky={sticky}
      data-sticky-surface={sticky ? "opaque" : undefined}
      className={cn(
        "px-2 py-2.5 sm:px-2.5 sm:py-3 lg:px-3 lg:py-4 text-start align-middle whitespace-nowrap [&:has([role=checkbox])]:pe-0",
        sticky === "start" && "sticky start-0 z-10 isolate border-e border-border !bg-[var(--table-row-surface)] bg-clip-padding",
        sticky === "end" && "sticky end-0 z-10 isolate border-s border-border !bg-[var(--table-row-surface)] bg-clip-padding",
        className
      )}
      {...props}
    >
      {isolateContent ? <bdi dir="auto">{children}</bdi> : children}
    </td>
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

/** Row actions collapse into the kebab below Tailwind's  breakpoint. */
const TABLE_ACTION_COLLAPSE_BREAKPOINT = 640
/** One kebab slot, sized for the 44px touch target plus cell padding. */
const TABLE_ACTION_COLLAPSED_WIDTH = "4.25rem"

const TABLE_ACTION_BUTTON_REM = 2.75
const TABLE_ACTION_GAP_REM = 0.375
const TABLE_ACTION_CELL_PADDING_REM = 1.5

function tableActionColumnWidth(actionCount: number) {
  const normalizedCount = Math.max(1, Math.floor(actionCount))
  return `${
    normalizedCount * TABLE_ACTION_BUTTON_REM +
    (normalizedCount - 1) * TABLE_ACTION_GAP_REM +
    TABLE_ACTION_CELL_PADDING_REM
  }rem`
}

type TableActionButtonProps = Omit<IconButtonProps, "size">

type TableActionDefinition = Omit<TableActionButtonProps, "children"> & {
  /** Stable table-level action identifier. */
  id: string
  /** Semantic icon rendered in this reserved slot. */
  icon: React.ReactNode
  /** Optional composition hook for a popover, dialog, or menu trigger. */
  render?: (button: React.ReactElement) => React.ReactNode
}

/**
 * Collapsed row-action control for narrow viewports.
 *
 * Exposes a single kebab trigger sized well above the 44px minimum touch
 * target, so a row's actions stay reachable on touch devices without the
 * action column consuming horizontal space.
 */
function TableRowActionsTrigger({
  label,
  ...props
}: Omit<React.ComponentProps<typeof IconButton>, "children" | "size">) {
  return (
    <IconButton
      {...props}
      label={label}
      data-slot="table-row-actions-trigger"
      variant="ghost"
      // 44px hit area on touch, without inflating the row on pointer devices.
      className={cn("size-11 sm:size-9", props.className)}
    >
      <EllipsisVerticalIcon aria-hidden="true" />
    </IconButton>
  )
}

/**
 * Set while rendering inside the collapsed row-actions menu, so the same
 * action children become labelled menu rows instead of icon-only buttons.
 */
const TableRowActionsMenuContext = React.createContext(false)

/**
 * The only supported row-action control inside a shared table action column.
 * It fixes icon sizing, tooltip behavior, accessible naming, and state
 * handling while still allowing links/popover triggers through `asChild`.
 *
 * Inside the collapsed menu it renders as a full-width row: the same icon,
 * followed by its `label` as visible text. Callers keep passing exactly one
 * control, and the menu presentation comes from the Design System.
 */
function TableActionButton({
  variant = "outline",
  ...props
}: TableActionButtonProps) {
  const inMenu = React.useContext(TableRowActionsMenuContext)

  if (inMenu) {
    const { label, children, className, ...rest } = props
    return (
      <Button
        {...rest}
        data-slot="table-action-button"
        data-row-action-item=""
        data-variant={variant}
        // Ghost keeps the menu flat; destructive keeps its danger semantics.
        variant={variant === "destructive" ? "destructive" : "ghost"}
        className={cn(
          "h-11 w-full justify-start gap-2.5 px-2.5 text-sm font-normal",
          className,
        )}
      >
        {children}
        <span className="min-w-0 truncate">{label}</span>
      </Button>
    )
  }

  return (
    <IconButton
      {...props}
      data-slot="table-action-button"
      size="icon-table"
      variant={variant}
    />
  )
}

type TableActionHeadProps = Omit<TableHeadProps, "sticky"> & {
  /** Fixed number of action slots declared by this table. */
  actionCount: number
}

/**
 * Shared action-column header. Its width is derived from `actionCount`, so
 * consumers cannot introduce page-specific action-column sizing.
 *
 * The same derivation is exported as `tableActionColumnWidth` for `table-fixed`
 * tables that need to size their data columns against the reserved slot width.
 */
function TableActionHead({
  actionCount,
  className,
  style,
  children,
  scope = "col",
  ...props
}: TableActionHeadProps) {
  const isCollapsed = useIsMobile(TABLE_ACTION_COLLAPSE_BREAKPOINT)
  const resolvedWidth = isCollapsed ? TABLE_ACTION_COLLAPSED_WIDTH : tableActionColumnWidth(actionCount)

  return (
    <TableHead
      {...props}
      data-slot="table-action-head"
      data-action-count={actionCount}
      sticky="end"
      scope={scope}
      className={cn(
        "pe-3 text-center shadow-[-8px_0_12px_-12px_var(--sticky-edge-shadow)] rtl:shadow-[8px_0_12px_-12px_var(--sticky-edge-shadow)]",
        className,
      )}
      style={{ ...style, width: resolvedWidth, minWidth: resolvedWidth, maxWidth: resolvedWidth }}
    >
      {children}
    </TableHead>
  )
}

type TableActionCellProps = Omit<TableCellProps, "sticky"> & {
  /** Must match the table's `TableActionHead` declaration. */
  actionCount: number
  /** Optional localized name for this row's action group. */
  label?: string
  contentAlign?: TableActionAlign
  /**
   * Ordered table-level action definitions. Keep every definition in the
   * array for every row and set `disabled` when it is not applicable.
   */
  actions?: readonly TableActionDefinition[]
}

const tableActionAlignment: Record<TableActionAlign, string> = {
  start: "justify-start rtl:justify-end",
  center: "justify-center",
  end: "justify-end rtl:justify-start",
}

/**
 * Shared fixed-slot row-action cell.
 *
 * Every row in a table declares the same `actionCount` and renders the same
 * ordered action definitions. Non-applicable definitions remain present as
 * `TableActionButton disabled`, preserving both semantics and alignment.
 */
function TableActionCell({
  actionCount,
  label,
  contentAlign = "center",
  actions,
  className,
  style,
  children,
  ...props
}: TableActionCellProps) {
  const { rowActions: rowActionsLabel } = useAccessibilityMessages()
  // Only one branch may mount: rendering children in both would duplicate
  // component state, ids, and any dialogs they own.
  const isCollapsed = useIsMobile(TABLE_ACTION_COLLAPSE_BREAKPOINT)
  const resolvedWidth = isCollapsed ? TABLE_ACTION_COLLAPSED_WIDTH : tableActionColumnWidth(actionCount)
  const actionContent = actions
    ? actions.map(({ id, icon, render, ...buttonProps }) => {
        const button = (
          <TableActionButton key={id} {...buttonProps}>
            {icon}
          </TableActionButton>
        )
        return (
          <React.Fragment key={id}>
            {render ? render(button) : button}
          </React.Fragment>
        )
      })
    : children

  /**
   * Below `sm` the reserved slots collapse into one kebab control opening a
   * single-column menu. Every entry shows its icon followed by a descriptive
   * text label, whether the caller passed `actions` definitions or raw
   * children — the children path re-renders each `TableActionButton` as a
   * labelled row through `TableRowActionsMenuContext`, so every existing table
   * inherits the layout without a migration.
   */
  const collapsedActions = actions ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <TableRowActionsTrigger label={label ?? rowActionsLabel} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        data-slot="table-row-actions-menu"
        aria-label={label ?? rowActionsLabel}
        align="end"
        collisionPadding={16}
        className="w-56 min-w-(--radix-dropdown-menu-trigger-width)"
      >
        {actions.map(({ id, icon, label: actionLabel, variant, disabled, render, ...rest }) => {
          const item = (
            <DropdownMenuItem
              key={id}
              data-slot="table-row-action-item"
              className="h-11 gap-2.5 px-2.5"
              disabled={disabled}
              variant={variant === "destructive" ? "destructive" : "default"}
              onSelect={rest.onClick as unknown as (event: Event) => void}
            >
              {icon}
              <span className="min-w-0 truncate">{actionLabel}</span>
            </DropdownMenuItem>
          )
          // Popover/dialog triggers own their own opening behavior.
          return <React.Fragment key={id}>{render ? render(item as React.ReactElement) : item}</React.Fragment>
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  ) : (
    <Popover>
      <PopoverTrigger asChild>
        <TableRowActionsTrigger label={label ?? rowActionsLabel} />
      </PopoverTrigger>
      <PopoverContent
        data-slot="table-row-actions-menu"
        // The entries are real buttons navigated with Tab, so this is a group
        // rather than a role=menu (which would require menuitem children).
        role="group"
        aria-label={label ?? rowActionsLabel}
        align="end"
        collisionPadding={16}
        // One column, sized to the widest label, with menu-scale spacing.
        className="w-56 min-w-(--radix-popover-trigger-width) flex-col items-stretch gap-0.5 p-1"
      >
        <TableRowActionsMenuContext.Provider value>
          {children}
        </TableRowActionsMenuContext.Provider>
      </PopoverContent>
    </Popover>
  )

  return (
    <TableCell
      {...props}
      data-slot="table-action-cell"
      data-action-count={actionCount}
      sticky="end"
      className={cn(
        "pe-3 shadow-[-8px_0_12px_-12px_var(--sticky-edge-shadow)] rtl:shadow-[8px_0_12px_-12px_var(--sticky-edge-shadow)]",
        className,
      )}
      style={{ ...style, width: resolvedWidth, minWidth: resolvedWidth, maxWidth: resolvedWidth }}
    >
      {isCollapsed ? (
        <div
          data-slot="table-row-actions"
          className={cn("flex w-full items-center", tableActionAlignment[contentAlign])}
        >
          {collapsedActions}
        </div>
      ) : (
        <div
          dir="ltr"
          role="group"
          aria-label={label}
          data-slot="table-action-group"
          data-action-count={actionCount}
          className={cn(
            "grid w-full grid-flow-col items-center gap-1.5",
            tableActionAlignment[contentAlign],
          )}
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, Math.floor(actionCount))}, ${TABLE_ACTION_BUTTON_REM}rem)`,
          }}
        >
          {actionContent}
        </div>
      )}
    </TableCell>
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
  TableActionButton,
  TableActionCell,
  TableActionHead,
  tableActionColumnWidth,
}
export type {
  TableActionAlign,
  TableActionButtonProps,
  TableActionCellProps,
  TableActionDefinition,
  TableActionHeadProps,
  TableCellProps,
  TableHeadProps,
  TableLayout,
  TableProps,
  TableStateRowProps,
  TableStickySide,
}
