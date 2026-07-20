"use client"

import * as React from "react"
import { Loader2Icon } from "lucide-react"
import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

type PageLoadingProps = React.ComponentProps<"div"> & {
  label?: React.ReactNode
  description?: React.ReactNode
  fullscreen?: boolean
}

function PageLoading({
  label,
  description,
  fullscreen = true,
  className,
  ...props
}: PageLoadingProps) {
  const messages = useAccessibilityMessages()
  return (
    <div
      data-slot="page-loading"
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 p-6 text-center",
        fullscreen ? "fixed inset-0 z-50 bg-background/95 backdrop-blur-sm" : "min-h-[40vh]",
        className,
      )}
      {...props}
    >
      <span className="relative flex size-12 items-center justify-center">
        <span className="absolute inset-0 animate-ping motion-status-ping rounded-full bg-primary/15" />
        <span className="relative flex size-10 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
          <Loader2Icon aria-hidden="true" className="size-5 animate-spin motion-status-spin text-busy-foreground" />
        </span>
      </span>
      <p className="text-sm font-medium text-foreground">{label ?? messages.loading}</p>
      {description && <p className="max-w-xs text-xs text-muted-foreground">{description}</p>}
    </div>
  )
}

export { PageLoading }
