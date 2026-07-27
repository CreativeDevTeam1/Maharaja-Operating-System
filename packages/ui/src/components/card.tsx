import * as React from "react"

import { cn } from "#lib/utils"

type DetailCardProps = React.ComponentProps<"div">

/**
 * Shared surface for compact record details in drawers, sheets, and popovers.
 * Keep feature-specific content outside this primitive so all detail views use
 * the same surface, border, radius, and elevation contract.
 */
function DetailCard({ className, ...props }: DetailCardProps) {
  return (
    <div
      data-slot="detail-card"
      data-detail-card
      className={cn(
        "rounded-xl border border-border/70 bg-card shadow-xs",
        className,
      )}
      {...props}
    />
  )
}

type DetailCardItemProps = Omit<React.ComponentProps<"div">, "title"> & {
  icon?: React.ElementType
  iconClassName?: string
  label: React.ReactNode
  value: React.ReactNode
  valueClassName?: string
}

/** Semantic name/value card used as a direct child of a description list. */
function DetailCardItem({
  icon: Icon,
  iconClassName,
  label,
  value,
  className,
  valueClassName,
  ...props
}: DetailCardItemProps) {
  return (
    <DetailCard
      data-detail-card-item
      className={cn(
        "group/detail-card relative min-w-0 p-3.5 transition-colors duration-motion-interactive hover:bg-muted/30",
        Icon && "min-h-16 ps-15",
        className,
      )}
      {...props}
    >
      <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {Icon ? (
          <span
            className={cn(
              "absolute start-3.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg bg-muted/70 text-foreground shadow-xs ring-1 ring-border/60 transition-colors group-hover/detail-card:bg-background",
              iconClassName,
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
        {label}
      </dt>
      <dd
        className={cn(
          "mt-0.5 min-w-0 break-words text-sm font-medium text-foreground",
          valueClassName,
        )}
      >
        {value}
      </dd>
    </DetailCard>
  )
}

function Card({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: "default" | "sm" }) {
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl bg-card py-3 text-sm text-card-foreground shadow-xs ring-1 ring-foreground/10 has-[>img:first-child]:pt-0 sm:gap-4 sm:py-4 lg:gap-6 lg:py-6 data-[size=sm]:gap-3 data-[size=sm]:py-3 sm:data-[size=sm]:gap-4 sm:data-[size=sm]:py-4 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl",
        className
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-3 sm:px-4 lg:px-6 group-data-[size=sm]/card:px-3 sm:group-data-[size=sm]/card:px-4 has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-3 sm:[.border-b]:pb-4 lg:[.border-b]:pb-6 group-data-[size=sm]/card:[.border-b]:pb-3 sm:group-data-[size=sm]/card:[.border-b]:pb-4",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        "font-heading text-base leading-normal font-medium group-data-[size=sm]/card:text-sm",
        className
      )}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 flex min-w-0 flex-wrap items-center gap-2 self-center justify-self-end",
        className
      )}
      {...props}
    />
  )
}

type CardHeaderControlsProps = React.ComponentProps<"div"> & {
  /** Localized accessible name for a related cluster of header controls. */
  label?: string
}

/**
 * Direction-neutral responsive control cluster for card headers.
 *
 * Controls stack on mobile, wrap when tablet space is constrained, and stay
 * aligned to logical inline-end in the shared desktop header row.
 */
function CardHeaderControls({
  className,
  label,
  role,
  ...props
}: CardHeaderControlsProps) {
  return (
    <div
      data-slot="card-header-controls"
      role={role ?? (label ? "group" : undefined)}
      aria-label={label}
      className={cn(
        "flex w-full min-w-0 flex-col items-stretch gap-2 sm:ms-auto sm:w-auto sm:max-w-[70%] sm:flex-row sm:flex-wrap sm:items-center sm:justify-end lg:max-w-none lg:flex-nowrap",
        className,
      )}
      {...props}
    />
  )
}

type CardHeaderLayoutProps = Omit<React.ComponentProps<typeof CardHeader>, "title"> & {
  /** Card section title, rendered as a semantic level-two heading. */
  title: React.ReactNode
  /** Optional supporting copy displayed directly below the title. */
  description?: React.ReactNode
  /** Optional visual displayed beside the title block. */
  leading?: React.ReactNode
  /** Search, filters, selectors, button groups, or contextual actions. */
  controls?: React.ReactNode
  /** Localized accessible name for the controls group. */
  controlsLabel?: string
  /** Stable heading id for region labelling. */
  titleId?: string
  titleClassName?: string
  descriptionClassName?: string
}

/**
 * Canonical interactive card header.
 *
 * The heading occupies logical inline-start and controls occupy inline-end in
 * one non-wrapping header row from the tablet breakpoint upward. Only the
 * controls cluster may wrap when tablet space is constrained; mobile stacks
 * the cluster below the heading.
 */
function CardHeaderLayout({
  title,
  description,
  leading,
  controls,
  controlsLabel,
  titleId,
  titleClassName,
  descriptionClassName,
  className,
  ...props
}: CardHeaderLayoutProps) {
  return (
    <CardHeader
      data-layout="interactive"
      className={cn(
        "flex! flex-col items-stretch gap-3 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-4",
        className,
      )}
      {...props}
    >
      <div
        data-slot="card-header-heading"
        className="flex min-w-0 items-start gap-3 sm:min-w-48 sm:max-w-[45%]"
      >
        {leading ? (
          <div data-slot="card-header-leading" className="shrink-0 self-start">
            {leading}
          </div>
        ) : null}
        <div className="min-w-0">
          <CardTitle className={cn("text-sm sm:text-base", titleClassName)}>
            <h2 id={titleId}>{title}</h2>
          </CardTitle>
          {description ? (
            <CardDescription
              className={cn("mt-1 text-xs sm:text-sm", descriptionClassName)}
            >
              {description}
            </CardDescription>
          ) : null}
        </div>
      </div>
      {controls ? (
        <CardHeaderControls
          label={controlsLabel}
        >
          {controls}
        </CardHeaderControls>
      ) : null}
    </CardHeader>
  )
}

/**
 * Responsive cluster for controls placed opposite a card title.
 *
 * Use this inside `CardHeaderLayout.controls` when controls are all filters.
 * The filter tracks are equal, direction-neutral, and container-responsive.
 */
type CardHeaderFiltersProps = React.ComponentProps<"div"> & {
  columns?: 2 | 3 | 4 | 6
}

const cardHeaderFilterColumns: Record<
  NonNullable<CardHeaderFiltersProps["columns"]>,
  string
> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  6: "sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6",
}

function CardHeaderFilters({
  columns = 2,
  className,
  ...props
}: CardHeaderFiltersProps) {
  return (
    <div
      data-slot="card-header-filters"
      data-columns={columns}
      role="group"
      className={cn(
        "grid w-full min-w-0 grid-cols-1 items-end gap-2 sm:w-auto sm:*:min-w-36",
        cardHeaderFilterColumns[columns],
        className,
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("min-w-0 px-3 sm:px-4 lg:px-6 group-data-[size=sm]/card:px-3 sm:group-data-[size=sm]/card:px-4", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-xl px-3 sm:px-4 lg:px-6 group-data-[size=sm]/card:px-3 sm:group-data-[size=sm]/card:px-4 [.border-t]:pt-3 sm:[.border-t]:pt-4 lg:[.border-t]:pt-6 group-data-[size=sm]/card:[.border-t]:pt-3 sm:group-data-[size=sm]/card:[.border-t]:pt-4",
        className
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardHeaderControls,
  CardHeaderFilters,
  CardHeaderLayout,
  CardDescription,
  CardContent,
  DetailCard,
  DetailCardItem,
}
export type {
  CardHeaderControlsProps,
  CardHeaderFiltersProps,
  CardHeaderLayoutProps,
  DetailCardItemProps,
  DetailCardProps,
}
