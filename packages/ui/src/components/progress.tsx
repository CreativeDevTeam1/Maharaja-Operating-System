"use client"

import * as React from "react"
import { Progress as ProgressPrimitive } from "radix-ui"

import { cn } from "#lib/utils"
import { useDirection } from "#components/direction"

function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  const dir = useDirection()
  const offset = 100 - (value || 0)
  const transform = dir === "rtl" ? `translateX(${offset}%)` : `translateX(-${offset}%)`

  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        "relative flex h-1.5 w-full items-center overflow-x-hidden rounded-full bg-muted",
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="size-full flex-1 bg-primary transition-transform duration-motion-emphasis"
        style={{ transform }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
