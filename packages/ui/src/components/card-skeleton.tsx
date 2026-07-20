"use client"

import * as React from "react"
import { Skeleton } from "#components/skeleton"
import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

type CardSkeletonProps = React.ComponentProps<"div"> & {
  lines?: number
  showHeader?: boolean
  showMedia?: boolean
  loadingLabel?: string
}

function CardSkeleton({
  lines = 3,
  showHeader = true,
  showMedia = false,
  loadingLabel,
  className,
  ...props
}: CardSkeletonProps) {
  const messages = useAccessibilityMessages()
  return (
    <div
      data-slot="card-skeleton"
      role="status"
      aria-label={loadingLabel ?? messages.loadingCard}
      className={cn("rounded-lg border border-border bg-card p-4 shadow-xs", className)}
      {...props}
    >
      {showMedia && <Skeleton className="mb-4 aspect-video w-full rounded-md" />}
      {showHeader && (
        <div className="mb-4 flex items-center gap-3">
          <Skeleton className="size-9 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-2 w-48" />
          </div>
        </div>
      )}
      <div className="space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <Skeleton
            key={`card-line-${idx}`}
            className={cn("h-3", idx === lines - 1 ? "w-2/3" : "w-full")}
          />
        ))}
      </div>
    </div>
  )
}

export { CardSkeleton }
