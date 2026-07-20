import * as React from "react"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { Card, CardContent } from "#components/card"
import { cn } from "#lib/utils"
import { toneStyles, type KpiTone } from "#lib/tone"

type KpiDelta = { value: React.ReactNode; up: boolean }

type KpiCardProps = {
  icon: React.ElementType
  label: React.ReactNode
  value: React.ReactNode
  sub?: React.ReactNode
  tone?: KpiTone
  delta?: KpiDelta
  className?: string
}

/**
 * Numeric KPI tile. Compact layout with icon, optional delta chip, label,
 * value, and sub-label. RTL-safe text alignment.
 */
function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = "default",
  delta,
  className,
}: KpiCardProps) {
  const s = toneStyles[tone] ?? toneStyles.default

  return (
    <Card
      data-slot="kpi-card"
      className={cn("relative h-full items-stretch justify-start overflow-hidden py-0", className)}
    >
      <CardContent className="flex h-full min-h-[128px] flex-col items-stretch justify-start p-3 sm:p-3.5 lg:p-4">
        <div className="flex flex-col items-stretch justify-start gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className={cn("flex items-center justify-center size-9 rounded-lg shrink-0", s.bg)}>
              <Icon className={cn("size-4", s.text)} />
            </div>
            {delta && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums font-mono px-1.5 py-0.5 rounded-md",
                  delta.up
                    ? "bg-danger/10 text-danger-foreground dark:text-danger-foreground"
                    : "bg-success/10 text-success-foreground dark:text-success-foreground",
                )}
              >
                {delta.up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                {delta.value}
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-[12px] font-medium leading-snug text-muted-foreground text-start">
            {label}
          </p>
          <p className="text-xl sm:text-2xl font-bold tracking-tight leading-none text-foreground font-mono tabular-nums text-start">
            {value}
          </p>
        </div>
        {sub && (
          <p className="mt-auto pt-2 text-[10px] sm:text-[11px] leading-snug text-muted-foreground truncate text-start">
            {sub}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export { KpiCard }
export type { KpiCardProps, KpiDelta }
