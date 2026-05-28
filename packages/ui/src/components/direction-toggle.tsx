"use client"

import * as React from "react"
import { Button } from "#components/button"
import { useLanguagePreference } from "#providers/app-preferences-provider"
import { cn } from "#lib/utils"

type DirectionToggleProps = React.ComponentProps<typeof Button> & {
  variant?: React.ComponentProps<typeof Button>["variant"]
  size?: React.ComponentProps<typeof Button>["size"]
  /** Compact pill mode: single letter; default rendering shows the destination language label. */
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
  const destinationLabel = isRtl ? "EN" : "\u0639"
  const fullDestination = isRtl ? "English" : "\u0627\u0644\u0639\u0631\u0628\u064a\u0629"
  const ariaLabel = isRtl
    ? "Switch to English"
    : "\u0627\u0644\u062a\u0628\u062f\u064a\u0644 \u0625\u0644\u0649 \u0627\u0644\u0639\u0631\u0628\u064a\u0629"

  return (
    <Button
      data-slot="direction-toggle"
      type="button"
      variant={variant}
      size={size}
      onClick={toggleLanguage}
      aria-label={ariaLabel}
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
