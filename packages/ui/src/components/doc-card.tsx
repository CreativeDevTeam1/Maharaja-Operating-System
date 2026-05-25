import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "#components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/card"
import { cn } from "#lib/utils"

type DocCardProps = {
  icon: React.ElementType
  title: React.ReactNode
  description: React.ReactNode
  children: React.ReactNode
  actionLabel?: React.ReactNode
  actionHref?: string
  className?: string
}

/**
 * Compact "module shortcut" card with a muted icon chip and an optional
 * bottom navigation button. Chevron flips with `dir`.
 */
function DocCard({
  icon: Icon,
  title,
  description,
  children,
  actionLabel,
  actionHref,
  className,
}: DocCardProps) {
  return (
    <Card data-slot="doc-card" className={cn("flex flex-col", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-sm">{title}</CardTitle>
            <CardDescription className="text-[11px] mt-0.5">{description}</CardDescription>
          </div>
          <div className="flex items-center justify-center size-9 rounded-lg bg-muted shrink-0">
            <Icon className="size-4 text-muted-foreground" />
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
                  <ChevronRight className="size-3.5 rtl:hidden" />
                  <ChevronLeft className="size-3.5 ltr:hidden" />
                </a>
              ) : (
                <>
                  {actionLabel}
                  <ChevronRight className="size-3.5 rtl:hidden" />
                  <ChevronLeft className="size-3.5 ltr:hidden" />
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export { DocCard }
export type { DocCardProps }
