"use client"

import * as React from "react"
import { Loader2Icon } from "lucide-react"
import { Button } from "@maharaja/ui/components/button"
import { cn } from "@maharaja/ui/lib/utils"

type ButtonLoadingProps = React.ComponentProps<typeof Button> & {
  loading?: boolean
  loadingText?: React.ReactNode
}

function ButtonLoading({
  loading = false,
  loadingText,
  disabled,
  children,
  className,
  ...props
}: ButtonLoadingProps) {
  return (
    <Button
      data-slot="button-loading"
      aria-busy={loading || undefined}
      disabled={loading || disabled}
      className={cn(className)}
      {...props}
    >
      {loading && <Loader2Icon className="animate-spin" />}
      {loading && loadingText ? loadingText : children}
    </Button>
  )
}

export { ButtonLoading }
