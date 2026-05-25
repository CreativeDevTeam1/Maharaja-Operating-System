import * as React from "react"
import { ArrowUpRight } from "lucide-react"
import { Button } from "#components/button"
import { Card, CardContent, CardHeader, CardTitle } from "#components/card"
import { cn } from "#lib/utils"
import { toneIcon, type Tone } from "#lib/tone"

type AlertCardProps = {
  icon: React.ElementType
  title: React.ReactNode
  count?: number
  tone: Tone
  children: React.ReactNode
  actionLabel?: React.ReactNode
  actionHref?: string
  className?: string
}

/**
 * Alert card with a tone-colored icon chip and an optional bottom action
 * button. Used by Inventory Workspace and any consumer that needs a
 * categorised "live signals" tile.
 */
function AlertCard({
  icon: Icon,
  title,
  count,
  tone,
  children,
  actionLabel,
  actionHref,
  className,
}: AlertCardProps) {
  return (
    <Card data-slot="alert-card" className={cn("flex flex-col", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm">
            {title}
            {typeof count === "number" && (
              <span className="ms-1.5 font-mono text-[11px] font-semibold text-muted-foreground">
                · {count}
              </span>
            )}
          </CardTitle>
          <div className={cn("flex items-center justify-center size-9 rounded-lg shrink-0", toneIcon[tone])}>
            <Icon className="size-4" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="!px-0 flex flex-col flex-1">
        <div className="flex-1">{children}</div>
        {actionLabel && (
          <div className="px-3 sm:px-4 lg:px-6 mt-auto pt-6 sm:pt-8 pb-3 sm:pb-4">
            <Button
              variant="outline"
              size="sm"
              className="w-full h-9 text-xs gap-1.5"
              asChild={!!actionHref}
            >
              {actionHref ? (
                <a href={actionHref}>
                  {actionLabel}
                  <ArrowUpRight className="size-3.5" />
                </a>
              ) : (
                <>
                  {actionLabel}
                  <ArrowUpRight className="size-3.5" />
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export { AlertCard }
export type { AlertCardProps }
