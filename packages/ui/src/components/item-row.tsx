"use client"

import * as React from "react"
import { cn } from "#lib/utils"
import { toneIcon, type Tone } from "#lib/tone"

type ItemRowProps = React.HTMLAttributes<HTMLDivElement> & {
  icon?: React.ElementType
  label: React.ReactNode
  meta?: React.ReactNode
  right?: React.ReactNode
  tone?: Tone
  onClick?: () => void
  disabled?: boolean
  wrapText?: boolean
}

/**
 * Generic list-row primitive used inside operational cards.
 * - Logical CSS only (no left/right) for RTL safety.
 * - Tone-aware icon chip.
 */
function ItemRow({
  icon: Icon,
  label,
  meta,
  right,
  tone = "default",
  onClick,
  disabled = false,
  wrapText = false,
  className,
  onKeyDown,
  role,
  tabIndex,
  ...rest
}: ItemRowProps) {
  const interactive = Boolean(onClick)

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event)
    if (event.defaultPrevented || !interactive || disabled) return
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      onClick?.()
    }
  }

  return (
    <div
      data-slot="item-row"
      data-disabled={disabled || undefined}
      role={role ?? (interactive ? "button" : undefined)}
      tabIndex={tabIndex ?? (interactive && !disabled ? 0 : undefined)}
      aria-disabled={interactive && disabled ? true : undefined}
      onClick={disabled ? undefined : onClick}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex items-center gap-2 border-b border-border px-3 py-3 transition-colors motion-hover last:border-0 sm:gap-3 sm:px-5 sm:py-3.5",
        interactive && !disabled && "cursor-pointer hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
      {...rest}
    >
      {Icon && (
        <div className={cn("flex items-center justify-center size-8 rounded-lg shrink-0", toneIcon[tone])}>
          <Icon className="size-4" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className={cn("text-start text-sm font-medium text-foreground", wrapText ? "break-words" : "truncate")}>{label}</p>
        {meta && <p className={cn("mt-0.5 text-start text-xs text-muted-foreground", wrapText ? "break-words" : "truncate")}>{meta}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  )
}

export { ItemRow }
export type { ItemRowProps }
