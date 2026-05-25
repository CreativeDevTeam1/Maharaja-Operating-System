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
  className,
  ...rest
}: ItemRowProps) {
  return (
    <div
      data-slot="item-row"
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-3 sm:py-3.5 border-b border-border last:border-0 transition-colors",
        onClick && "cursor-pointer hover:bg-muted/40",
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
        <p className="text-sm font-medium text-foreground truncate rtl:text-right">{label}</p>
        {meta && <p className="text-xs text-muted-foreground mt-0.5 truncate rtl:text-right">{meta}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  )
}

export { ItemRow }
export type { ItemRowProps }
