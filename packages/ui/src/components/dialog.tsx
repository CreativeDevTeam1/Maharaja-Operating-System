"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { cn } from "#lib/utils"
import { OVERLAY_VIEWPORT_SCROLL_CLASS } from "#lib/overlay"
import { Button } from "#components/button"

const DialogRestoreFocusContext =
  React.createContext<React.MutableRefObject<HTMLElement | null> | null>(null)

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  const restoreFocusRef = React.useRef<HTMLElement | null>(null)

  return (
    <DialogRestoreFocusContext.Provider value={restoreFocusRef}>
      <DialogPrimitive.Root data-slot="dialog" {...props} />
    </DialogRestoreFocusContext.Provider>
  )
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-motion-fast supports-backdrop-filter:backdrop-blur-xs data-open:motion-enter data-closed:motion-exit data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  size = "default",
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  /**
   * Shared modal width scale. `sm`/`default` cover confirmations and short
   * forms; `lg` covers record detail views; `xl` covers multi-step and
   * multi-column workflows. Mobile stays edge-to-edge at every size.
   */
  size?: "default" | "sm" | "lg" | "xl"
}) {
  const restoreFocusRef = React.useContext(DialogRestoreFocusContext)

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-size={size}
        className={cn(
          "group/dialog-content fixed top-1/2 start-1/2 z-50 grid min-w-0 w-[calc(100%-2rem)] -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 gap-6 rounded-xl bg-popover p-4 text-popover-foreground ring-1 ring-foreground/10 duration-motion-fast outline-none sm:p-6 data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=lg]:max-w-xs data-[size=xl]:max-w-xs data-[size=default]:sm:max-w-lg data-[size=lg]:sm:max-w-2xl data-[size=xl]:sm:max-w-5xl data-open:motion-enter data-closed:motion-exit data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          OVERLAY_VIEWPORT_SCROLL_CLASS,
          className
        )}
        onOpenAutoFocus={(event) => {
          if (
            restoreFocusRef &&
            document.activeElement instanceof HTMLElement &&
            document.activeElement !== document.body
          ) {
            restoreFocusRef.current = document.activeElement
          }
          onOpenAutoFocus?.(event)
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          if (event.defaultPrevented) return

          const target = restoreFocusRef?.current
          if (restoreFocusRef) restoreFocusRef.current = null
          if (!target?.isConnected) return

          event.preventDefault()
          target.focus()
        }}
        onEscapeKeyDown={(event) => {
          onEscapeKeyDown?.(event)
          if (event.defaultPrevented) return

          const focused = document.activeElement
          if (
            focused instanceof HTMLElement &&
            focused.matches('[role="combobox"][aria-expanded="true"]')
          ) {
            // The first Escape belongs to the nested popup. Base UI closes
            // the list on the same keyboard event; the enclosing Dialog must
            // remain open until a subsequent Escape.
            event.preventDefault()
          }
        }}
        {...props}
      />
    </DialogPortal>
  )
}

/**
 * Title stacked above its description — the reading order a dialog header implies.
 * The old default laid the two out in a row, which pushed the description alongside
 * the title and wrapped both into narrow columns; every caller that cared already
 * overrode it back to `flex-col items-start gap-1.5`, so that is now the default.
 */
function DialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col items-start gap-1.5 text-start", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 group-data-[size=sm]/dialog-content:grid group-data-[size=sm]/dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function DialogMedia({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-media"
      className={cn(
        "inline-flex size-16 items-center justify-center rounded-md bg-muted sm:group-data-[size=default]/dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-8",
        className
      )}
      {...props}
    />
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-heading text-lg font-medium sm:group-data-[size=default]/dialog-content:group-has-data-[slot=dialog-media]/dialog-content:col-start-2",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-balance text-muted-foreground md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function DialogAction({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <DialogPrimitive.Close
        data-slot="dialog-action"
        className={cn(className)}
        {...props}
      />
    </Button>
  )
}

function DialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <DialogPrimitive.Close
        data-slot="dialog-cancel"
        className={cn(className)}
        {...props}
      />
    </Button>
  )
}

export {
  Dialog,
  DialogAction,
  DialogCancel,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogMedia,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
