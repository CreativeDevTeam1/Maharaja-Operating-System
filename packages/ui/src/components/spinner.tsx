"use client"

import { cn } from "#lib/utils"
import { Loader2Icon } from "lucide-react"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

function Spinner({
  className,
  "aria-label": ariaLabel,
  ...props
}: React.ComponentProps<"svg">) {
  const messages = useAccessibilityMessages()
  return (
    <Loader2Icon
      role="status"
      aria-label={ariaLabel ?? messages.loading}
      className={cn("size-4 animate-spin motion-status-spin text-busy-foreground", className)}
      {...props}
    />
  )
}

export { Spinner }
