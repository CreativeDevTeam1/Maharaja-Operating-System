import * as React from "react"
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react"
import { Card, CardContent } from "#components/card"
import { Skeleton } from "#components/skeleton"
import { cn } from "#lib/utils"
import { toneIcon, toneText, type KpiTone } from "#lib/tone"

type KpiTrendDirection = "up" | "down" | "flat"

type KpiTrend = {
  value: React.ReactNode
  direction: KpiTrendDirection
  /** Semantic meaning is independent from direction: rising errors are negative, rising revenue is positive. */
  sentiment?: KpiTone
  label?: React.ReactNode
  accessibleLabel?: string
}

/** @deprecated Prefer `KpiTrend`, which separates direction from semantic sentiment. */
type KpiDelta = { value: React.ReactNode; up: boolean }

type KpiCardState = "ready" | "loading" | "empty" | "error"

type KpiCardProps = {
  icon?: React.ElementType
  label: React.ReactNode
  value?: React.ReactNode
  sub?: React.ReactNode
  tone?: KpiTone
  trend?: KpiTrend
  /** @deprecated Use `trend` for explicit direction and sentiment. */
  delta?: KpiDelta
  action?: React.ReactNode
  state?: KpiCardState
  stateMessage?: React.ReactNode
  accessibilityLabel?: string
  density?: "default" | "compact"
  valueAlign?: "start" | "end" | "right"
  className?: string
}

type KpiCardGridProps = React.ComponentProps<"div">

function legacyTrend(delta?: KpiDelta): KpiTrend | undefined {
  if (!delta) return undefined
  return {
    value: delta.value,
    direction: delta.up ? "up" : "down",
    sentiment: delta.up ? "danger" : "success",
  }
}

function TrendIcon({ direction }: { direction: KpiTrendDirection }) {
  if (direction === "up") return <ArrowUpRight aria-hidden="true" className="size-3.5" />
  if (direction === "down") return <ArrowDownRight aria-hidden="true" className="size-3.5" />
  return <Minus aria-hidden="true" className="size-3.5" />
}

/**
 * Enterprise KPI summary with a stable label/context/value/footer hierarchy.
 *
 * Values always retain the strongest visual emphasis. Semantic tones are
 * reserved for the supporting icon and trend so a grid remains easy to scan.
 * Use `KpiCardGrid` to preserve the shared responsive column and gap contract.
 */
function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = "default",
  trend,
  delta,
  action,
  state = "ready",
  stateMessage,
  accessibilityLabel,
  density = "default",
  valueAlign = "start",
  className,
}: KpiCardProps) {
  const labelId = React.useId()
  const resolvedTrend = trend ?? legacyTrend(delta)
  const resolvedTone: KpiTone = state === "error" ? "danger" : state === "empty" ? "muted" : tone
  const displayValue = state === "empty" || state === "error" ? "\u2014" : value
  const supportingText = state === "ready" ? sub : stateMessage ?? sub
  const liveRole = state === "loading" ? "status" : state === "error" ? "alert" : undefined

  return (
    <Card
      data-slot="kpi-card"
      data-state={state}
      data-density={density}
      role={liveRole ?? "group"}
      aria-live={state === "error" ? "polite" : undefined}
      aria-busy={state === "loading" || undefined}
      aria-label={accessibilityLabel}
      aria-labelledby={accessibilityLabel ? undefined : labelId}
      className={cn(
        "relative h-full min-w-0 items-stretch gap-0 overflow-hidden py-0 transition-[box-shadow,--tw-ring-color] duration-motion-interactive sm:gap-0 sm:py-0 lg:gap-0 lg:py-0",
        "has-[a:hover]:shadow-sm has-[button:hover]:shadow-sm focus-within:ring-3 focus-within:ring-ring/50",
        density === "compact" ? "min-h-36" : "min-h-40 sm:min-h-44",
        className,
      )}
    >
      <CardContent
        className={cn(
          "flex h-full min-w-0 flex-col",
          density === "compact" ? "p-4 sm:p-4 lg:p-4" : "p-4 sm:p-5 lg:p-5",
        )}
      >
        {state === "loading" ? (
          <>
            <span id={labelId} className="sr-only">{label}</span>
            <div aria-hidden="true" className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="size-8 shrink-0 rounded-md" />
              </div>
              <Skeleton className="mt-5 h-8 w-3/5" />
              <Skeleton className="mt-auto h-3 w-2/5" />
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="min-h-8 min-w-0 flex-1">
                <p id={labelId} className="line-clamp-2 text-sm font-medium leading-5 text-foreground">{label}</p>
              </div>
              {Icon ? (
                <span
                  aria-hidden="true"
                  className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", toneIcon[resolvedTone])}
                >
                  <Icon className="size-4" />
                </span>
              ) : null}
            </div>

            <p
              data-slot="kpi-card-value"
              className={cn(
                "mt-5 min-w-0 font-mono text-3xl font-semibold leading-none tracking-tight text-foreground tabular-nums [overflow-wrap:anywhere]",
                valueAlign === "right" ? "text-right" : valueAlign === "end" ? "text-end" : "text-start",
                density === "compact" && "text-2xl",
                state === "error" && toneText.danger,
              )}
            >
              <bdi dir="auto">{displayValue}</bdi>
            </p>

            {supportingText || resolvedTrend || action ? (
              <div className="mt-auto min-w-0 pt-3 text-xs">
                {resolvedTrend || action ? (
                  <div className="flex min-h-11 min-w-0 items-center justify-between gap-3">
                    {resolvedTrend ? (
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          aria-label={resolvedTrend.accessibleLabel}
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1 font-mono font-medium tabular-nums",
                            toneText[resolvedTrend.sentiment ?? "default"],
                          )}
                        >
                          <TrendIcon direction={resolvedTrend.direction} />
                          <bdi dir="auto">{resolvedTrend.value}</bdi>
                        </span>
                        {resolvedTrend.label ? (
                          <span className="truncate text-muted-foreground">{resolvedTrend.label}</span>
                        ) : null}
                      </div>
                    ) : (
                      <span />
                    )}
                    {action ? (
                      <div
                        data-slot="kpi-card-action"
                        // The whole card should be clickable, not just this small label. Rather
                        // than a `::after` pseudo-overlay (unreliable hit-testing across nested
                        // stacking contexts), the action's own `<a>`/`<button>` is stretched with
                        // `absolute inset-0` to the full Card (the nearest `relative` ancestor),
                        // with its content pinned to the bottom-right corner via flex so it still
                        // reads as a small label. That's a real, directly-clickable element sized
                        // to the whole card, not a hit-testing trick.
                        className="ms-auto shrink-0 [&_a]:absolute [&_a]:inset-0 [&_a]:z-10 [&_a]:flex [&_a]:items-end [&_a]:justify-end [&_a]:rounded-md [&_a]:p-4 [&_a]:font-medium [&_a]:text-foreground [&_a]:underline-offset-4 [&_a]:outline-none [&_a]:hover:underline [&_a]:sm:p-5 [&_a]:lg:p-5 [&_button]:absolute [&_button]:inset-0 [&_button]:z-10 [&_button]:flex [&_button]:items-end [&_button]:justify-end [&_button]:p-4 [&_button]:sm:p-5 [&_button]:lg:p-5"
                      >
                        {action}
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {supportingText ? (
                  <p className="line-clamp-2 leading-4 text-muted-foreground">{supportingText}</p>
                ) : null}
              </div>
            ) : null}
          </>
        )}
        {state === "loading" && stateMessage ? <span className="sr-only">{stateMessage}</span> : null}
      </CardContent>
    </Card>
  )
}

/**
 * Adaptive Flexbox group for one to four comparable KPI summaries.
 *
 * Cards stack on mobile, share a single row when one to three are present on
 * tablet, form a 2 x 2 layout when four are present on tablet, and distribute
 * evenly in rows of up to four on desktop.
 */
function KpiCardGrid({ className, children, ...props }: KpiCardGridProps) {
  const cardCount = React.Children.toArray(children).length
  const wrapsOnTablet = cardCount >= 4

  return (
    <div
      data-slot="kpi-card-grid"
      data-layout="adaptive-flex"
      data-card-count={cardCount}
      className={cn(
        "flex min-w-0 flex-wrap gap-3 sm:gap-4",
        "[&>[data-slot=kpi-card]]:min-w-0 [&>[data-slot=kpi-card]]:basis-full [&>[data-slot=kpi-card]]:grow [&>[data-slot=kpi-card]]:shrink",
        wrapsOnTablet
          ? "sm:[&>[data-slot=kpi-card]]:basis-[calc(50%_-_0.5rem)]"
          : "sm:[&>[data-slot=kpi-card]]:basis-0",
        "lg:[&>[data-slot=kpi-card]]:basis-[calc(25%_-_0.75rem)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export { KpiCard, KpiCardGrid }
export type {
  KpiCardGridProps,
  KpiCardProps,
  KpiCardState,
  KpiDelta,
  KpiTrend,
  KpiTrendDirection,
}
