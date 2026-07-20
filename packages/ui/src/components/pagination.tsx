"use client"

import * as React from "react"

import { cn } from "#lib/utils"
import { Button } from "#components/button"
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "lucide-react"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

function Pagination({
  className,
  "aria-label": ariaLabel,
  ...props
}: React.ComponentProps<"nav">) {
  const messages = useAccessibilityMessages()
  return (
    <nav
      role="navigation"
      aria-label={ariaLabel ?? messages.pagination}
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationLinkProps = {
  isActive?: boolean
} & Pick<React.ComponentProps<typeof Button>, "size"> &
  React.ComponentProps<"a">

function PaginationLink({
  className,
  isActive,
  size = "icon",
  ...props
}: PaginationLinkProps) {
  return (
    <Button
      asChild
      variant={isActive ? "outline" : "ghost"}
      size={size}
      className={cn(className)}
    >
      <a
        aria-current={isActive ? "page" : undefined}
        data-slot="pagination-link"
        data-active={isActive}
        {...props}
      />
    </Button>
  )
}

function PaginationPrevious({
  className,
  text,
  "aria-label": ariaLabel,
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  const messages = useAccessibilityMessages()
  return (
    <PaginationLink
      aria-label={ariaLabel ?? messages.previousPage}
      size="default"
      className={cn("ps-2!", className)}
      {...props}
    >
      <ChevronLeftIcon data-icon="inline-start" />
      <span className="hidden sm:block">{text ?? messages.previous}</span>
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  text,
  "aria-label": ariaLabel,
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  const messages = useAccessibilityMessages()
  return (
    <PaginationLink
      aria-label={ariaLabel ?? messages.nextPage}
      size="default"
      className={cn("pe-2!", className)}
      {...props}
    >
      <span className="hidden sm:block">{text ?? messages.next}</span>
      <ChevronRightIcon data-icon="inline-end" />
    </PaginationLink>
  )
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  const messages = useAccessibilityMessages()
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "flex size-9 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <MoreHorizontalIcon
      />
      <span className="sr-only">{messages.morePages}</span>
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
