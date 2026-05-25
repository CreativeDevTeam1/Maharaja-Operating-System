"use client"

import * as React from "react"
import { Button } from "@maharaja/ui/components/button"
import { useLanguagePreference } from "@maharaja/ui/providers/app-preferences-provider"
import { cn } from "@maharaja/ui/lib/utils"

type DirectionToggleProps = React.ComponentProps<typeof Button> & {
  variant?: React.ComponentProps<typeof Button>["variant"]
  size?: React.ComponentProps<typeof Button>["size"]
  /** Compact pill mode — single letter; default rendering shows the destination language label. */
  compact?: boolean
}

function DirectionToggle({
  className,
  variant = "ghost",
  size = "icon",
  compact = true,
  ...props
}: DirectionToggleProps) {
  const { language, toggleLanguage } = useLanguagePreference()
  const isRtl = language === "ar"
  const destinationLabel = isRtl ? "EN" : "ع"
  const fullDestination = isRtl ? "English" : "العربية"

  return (
    <Button
      data-slot="direction-toggle"
      type="button"
      variant={variant}
      size={size}
      onClick={toggleLanguage}
      aria-label={isRtl ? "Switch to English" : "التبديل إلى العربية"}
      className={cn(size === "icon" && "size-8 rounded-full text-muted-foreground", className)}
      {...props}
    >
      <span className={cn("font-semibold", compact ? "text-xs" : "text-sm")}>
        {compact ? destinationLabel : fullDestination}
      </span>
    </Button>
  )
}

export { DirectionToggle }
