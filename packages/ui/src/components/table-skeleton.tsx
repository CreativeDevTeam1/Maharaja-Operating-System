"use client"

import * as React from "react"
import { Skeleton } from "#components/skeleton"
import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

type TableSkeletonProps = React.ComponentProps<"div"> & {
  rows?: number
  columns?: number
  showHeader?: boolean
  loadingLabel?: string
  /** Matches the fixed Table viewport by default. */
  layout?: "fixed" | "content"
}

function TableSkeleton({
  rows = 5,
  columns = 6,
  showHeader = true,
  loadingLabel,
  layout = "fixed",
  className,
  ...props
}: TableSkeletonProps) {
  const messages = useAccessibilityMessages()
  return (
    <div
      data-slot="table-skeleton"
      data-layout={layout}
      role="status"
      aria-label={loadingLabel ?? messages.loadingRows}
      className={cn(
        "w-full overflow-hidden",
        layout === "fixed" && "h-[var(--table-card-viewport-height)]",
        className,
      )}
      {...props}
    >
      {showHeader && (
        <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-3 py-2.5">
          {Array.from({ length: columns }).map((_, idx) => (
            <Skeleton key={`th-${idx}`} className="h-3 flex-1" />
          ))}
        </div>
      )}
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={`tr-${rowIdx}`} className="flex items-center gap-3 px-3 py-3">
            {Array.from({ length: columns }).map((_, colIdx) => (
              <Skeleton
                key={`td-${rowIdx}-${colIdx}`}
                className={cn(
                  "h-4 flex-1",
                  colIdx === 0 && "max-w-24",
                  colIdx === columns - 1 && "max-w-32",
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export { TableSkeleton }
