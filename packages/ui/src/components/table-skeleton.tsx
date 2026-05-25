"use client"

import * as React from "react"
import { Skeleton } from "@maharaja/ui/components/skeleton"
import { cn } from "@maharaja/ui/lib/utils"

type TableSkeletonProps = React.ComponentProps<"div"> & {
  rows?: number
  columns?: number
  showHeader?: boolean
}

function TableSkeleton({
  rows = 5,
  columns = 6,
  showHeader = true,
  className,
  ...props
}: TableSkeletonProps) {
  return (
    <div
      data-slot="table-skeleton"
      role="status"
      aria-label="Loading rows"
      className={cn("w-full overflow-hidden", className)}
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
