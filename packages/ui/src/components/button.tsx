"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { Loader2Icon } from "lucide-react"

import { cn } from "#lib/utils"
import { useAccessibilityMessages } from "#providers/app-preferences-provider"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform,text-decoration-color] duration-motion-interactive outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border bg-background shadow-xs hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-danger/10 text-danger-foreground hover:bg-danger/20 focus-visible:border-danger/40 focus-visible:ring-danger/30 dark:bg-danger/20 dark:hover:bg-danger/30",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5",
        lg: "h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2",
        icon: "size-9",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-md",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  loading = false,
  loadingText,
  loadingLabel,
  disabled,
  children,
  type,
  onClick,
  onKeyDown,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    loading?: boolean
    loadingText?: React.ReactNode
    loadingLabel?: string
  }) {
  const Comp = asChild ? Slot.Root : "button"
  const messages = useAccessibilityMessages()
  const isDisabled = Boolean(loading || disabled)

  const handleClick = React.useCallback<React.MouseEventHandler<HTMLElement>>(
    (event) => {
      if (isDisabled) {
        event.preventDefault()
        event.stopPropagation()
        return
      }
      ;(onClick as React.MouseEventHandler<HTMLElement> | undefined)?.(event)
    },
    [isDisabled, onClick],
  )

  const handleKeyDown = React.useCallback<React.KeyboardEventHandler<HTMLElement>>(
    (event) => {
      if (isDisabled && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault()
        event.stopPropagation()
        return
      }
      ;(onKeyDown as React.KeyboardEventHandler<HTMLElement> | undefined)?.(event)
    },
    [isDisabled, onKeyDown],
  )

  const spinner = loading ? (
    <Loader2Icon aria-hidden="true" className="animate-spin motion-status-spin text-current opacity-100" />
  ) : null

  let content = children
  if (loading) {
    const loadingContent = loadingText ?? children
    content = (
      <>
        {spinner}
        {loadingContent}
        <span className="sr-only" role="status" aria-live="polite">
          {loadingLabel ?? messages.loading}
        </span>
      </>
    )
  }

  const slottedContent =
    asChild && React.isValidElement(children) && loading
      ? React.cloneElement(
          children as React.ReactElement<{ children?: React.ReactNode }>,
          undefined,
          content,
        )
      : content

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      aria-disabled={asChild && isDisabled ? true : undefined}
      disabled={!asChild ? isDisabled : undefined}
      tabIndex={asChild && isDisabled ? -1 : undefined}
      type={!asChild ? (type ?? "button") : undefined}
      onClick={handleClick as React.MouseEventHandler<HTMLButtonElement>}
      onKeyDown={handleKeyDown as React.KeyboardEventHandler<HTMLButtonElement>}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {slottedContent}
    </Comp>
  )
}

export { Button, buttonVariants }
