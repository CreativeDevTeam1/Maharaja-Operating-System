"use client"

import * as React from "react"
import { cn } from "@maharaja/ui/lib/utils"

type UnreadBadgeProps = React.ComponentProps<"span"> & {
  count?: number
  max?: number
  tone?: "primary" | "danger" | "neutral"
  /** Render as a small dot instead of a numeric badge. */
  asDot?: boolean
}

function UnreadBadge({
  count = 0,
  max = 99,
  tone = "primary",
  asDot = false,
  className,
  children,
  ...props
}: UnreadBadgeProps) {
  if (count <= 0 && !children) return null

  const display = children ?? (count > max ? `${max}+` : String(count))

  return (
    <span
      data-slot="unread-badge"
      aria-label={typeof display === "string" ? `${display} unread` : undefined}
      className={cn(
        asDot
          ? "inline-flex size-2 rounded-full"
          : "inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-4",
        tone === "primary" && "bg-primary text-primary-foreground",
        tone === "danger" && "bg-red-500 text-white",
        tone === "neutral" && "bg-muted text-muted-foreground",
        className,
      )}
      {...props}
    >
      {!asDot && display}
    </span>
  )
}

export { UnreadBadge }
