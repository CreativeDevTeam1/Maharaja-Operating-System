"use client"

import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "#components/button"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "#components/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/select"
import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

type DataTablePaginationProps = {
  page: number
  totalPages: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: readonly number[]
  /** ID of the table viewport controlled by this pagination footer. */
  controls?: string
  disabled?: boolean
  className?: string
}

/**
 * Pagination footer for fixed-height data-table cards.
 *
 * The footer never unmounts for a single or empty page, its page-number slots
 * remain stable while paging, and page-size changes reset safely in the
 * consuming pagination state. This keeps the table-card boundary stationary.
 */
function DataTablePagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  controls,
  disabled = false,
  className,
}: DataTablePaginationProps) {
  const messages = useAccessibilityMessages()
  const selectId = React.useId()
  const selectLabelId = React.useId()
  const safeTotalItems = Math.max(0, totalItems)
  const safeTotalPages = Math.max(1, totalPages)
  const safePage = Math.min(Math.max(1, page), safeTotalPages)
  const safePageSize = Math.max(1, pageSize)
  const from = safeTotalItems === 0 ? 0 : (safePage - 1) * safePageSize + 1
  const to = Math.min(safePage * safePageSize, safeTotalItems)
  const pages = buildPageList(safePage, safeTotalPages)
  const cannotGoPrevious = disabled || safePage <= 1
  const cannotGoNext = disabled || safePage >= safeTotalPages
  const sizes = Array.from(new Set([...pageSizeOptions, safePageSize]))
    .filter((size) => Number.isInteger(size) && size > 0)
    .sort((a, b) => a - b)

  return (
    <div
      data-slot="data-table-pagination"
      className={cn(
        "grid min-h-28 grid-cols-1 grid-rows-2 items-center gap-2 border-t border-border px-3 py-2 sm:min-h-[var(--table-pagination-height)] sm:grid-cols-[minmax(0,1fr)_auto] sm:grid-rows-1 sm:gap-4 sm:px-4",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span aria-live="polite" aria-atomic="true" className="tabular-nums">
          {messages.showingRows(from, to, safeTotalItems)}
        </span>
        {onPageSizeChange ? (
          <div className="flex items-center gap-2">
            {/*
              A plain span, not a <label>: the Radix trigger is a
              <button role="combobox">, which `for`/`htmlFor` does not name.
              `aria-labelledby` is what carries the visible text to the
              accessible name, and it also keeps the selected size out of it.
            */}
            <span id={selectLabelId} className="whitespace-nowrap">
              {messages.rowsPerPage}
            </span>
            <Select
              value={String(safePageSize)}
              disabled={disabled}
              onValueChange={(value) => onPageSizeChange(Number(value))}
            >
              {/*
                `aria-controls` is deliberately not forwarded here. Radix owns
                that attribute on the trigger to point at its own listbox, so
                pointing it at the table viewport would break the combobox
                relationship. The page buttons below still carry it.
              */}
              <SelectTrigger
                id={selectId}
                size="sm"
                width="content"
                aria-labelledby={selectLabelId}
              >
                <SelectValue />
              </SelectTrigger>
              {/*
                The shared content floor (min-w-36) is sized for label-length
                options. These are two-digit row counts, so the menu is left to
                hug its content rather than open four times wider than needed.
              */}
              <SelectContent className="min-w-0">
                {sizes.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      <Pagination className="mx-0 w-auto justify-end" aria-label={messages.pagination}>
        <PaginationContent className="gap-0 sm:gap-1">
          <PaginationItem>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={cannotGoPrevious}
              aria-label={messages.previousPage}
              aria-controls={controls}
              onClick={() => onPageChange(safePage - 1)}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </Button>
          </PaginationItem>

          {pages.map((item, index) =>
            item === "placeholder" ? (
              <PaginationItem key={`placeholder-${index}`} aria-hidden="true">
                <Button
                  type="button"
                  size="icon"
                  disabled
                  tabIndex={-1}
                  className="invisible"
                  aria-hidden="true"
                />
              </PaginationItem>
            ) : item === "ellipsis" ? (
              <PaginationItem key={`ellipsis-${index}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : (
              <PaginationItem key={item}>
                <Button
                  type="button"
                  variant={item === safePage ? "outline" : "ghost"}
                  size="icon"
                  disabled={disabled}
                  aria-current={item === safePage ? "page" : undefined}
                  aria-label={messages.goToPage(item)}
                  aria-controls={controls}
                  onClick={() => onPageChange(item)}
                >
                  {item}
                </Button>
              </PaginationItem>
            ),
          )}

          <PaginationItem>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={cannotGoNext}
              aria-label={messages.nextPage}
              aria-controls={controls}
              onClick={() => onPageChange(safePage + 1)}
            >
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          </PaginationItem>
        </PaginationContent>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {messages.pageOf(safePage, safeTotalPages)}
        </span>
      </Pagination>
    </div>
  )
}

type PageListItem = number | "ellipsis" | "placeholder"

/** Five stable page slots prevent pagination width from changing by page. */
function buildPageList(current: number, total: number): PageListItem[] {
  if (total <= 5) {
    return Array.from({ length: 5 }, (_, index) =>
      index < total ? index + 1 : "placeholder",
    )
  }
  if (current <= 3) return [1, 2, 3, "ellipsis", total]
  if (current >= total - 2) return [1, "ellipsis", total - 2, total - 1, total]
  return [1, "ellipsis", current, "ellipsis", total]
}

export { DataTablePagination, buildPageList }
export type { DataTablePaginationProps, PageListItem }
