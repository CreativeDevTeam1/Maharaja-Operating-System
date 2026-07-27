"use client"

import * as React from "react"
import {
  notificationPolicy,
  resolveNotificationPositions,
  type NotificationDirection,
} from "@maharaja/design-system"
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  ShieldAlertIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"
import {
  Toaster as Sonner,
  toast as sonnerToast,
  type ExternalToast,
  type ToasterProps,
} from "sonner"

import { Button } from "#components/button"
import { useDirection } from "#components/direction"
import { cn } from "#lib/utils"
import { useTheme } from "#providers/theme-provider"

const ALERT_TOASTER_ID = "maharaja-global-alerts"
const SUCCESS_TOASTER_ID = "maharaja-global-success"

type PendingNotification = {
  id: string | number
  publish: () => string | number
}

let notificationHostCount = 0
let notificationSequence = 0
let pendingNotifications: PendingNotification[] = []

type NotificationVariant =
  | "success"
  | "info"
  | "warning"
  | "error"
  | "urgent"
  | "loading"

type ToastAction = {
  label: React.ReactNode
  onClick: () => void
}

type ToastOptions = {
  description?: React.ReactNode
  action?: ToastAction
  /** Use for an existing button row or link supplied by a declarative status. */
  actions?: React.ReactNode
  closeButton?: boolean
  duration?: number
  id?: string | number
  icon?: React.ReactNode
  /**
   * Alerts are persistent and successes are temporary by default. Override
   * only when the business state explicitly requires different behavior.
   */
  persistent?: boolean
  dismissible?: boolean
  onDismiss?: () => void
  onAutoClose?: () => void
  testId?: string
}

type AppToasterProps = Omit<ToasterProps, "dir" | "id" | "position">

type NotificationEffectProps = ToastOptions & {
  active?: boolean
  variant: Exclude<NotificationVariant, "loading">
  title?: React.ReactNode
  /**
   * Treat a same-location unmount as business-state resolution. Route changes
   * always preserve the notification because the application-scoped host
   * survives navigation. Defaults to true for active alerts and false for
   * success confirmations so their auto-dismiss timer can finish.
   */
  dismissOnUnmount?: boolean
  /**
   * Preserve an emitted notification when route content unmounts. Disable for
   * draft-only state that no longer exists after leaving its editor.
   */
  preserveOnNavigation?: boolean
}

type PendingChangesToastProps = {
  count: number
  title: React.ReactNode
  description?: React.ReactNode
  saveLabel: React.ReactNode
  savingLabel?: React.ReactNode
  dismissLabel: React.ReactNode
  actionsLabel?: string
  onSave: () => void
  onDismiss: () => void
  saving?: boolean
  variant?: Extract<NotificationVariant, "info" | "warning" | "error">
  id?: string | number
  testId?: string
}

const notificationA11yCopy = {
  en: {
    alerts: "System notifications",
    success: "Success notifications",
    close: "Dismiss notification",
  },
  ar: {
    alerts: "\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0627\u0644\u0646\u0638\u0627\u0645",
    success: "\u0625\u0634\u0639\u0627\u0631\u0627\u062a \u0627\u0644\u0646\u062c\u0627\u062d",
    close: "\u0625\u063a\u0644\u0627\u0642 \u0627\u0644\u0625\u0634\u0639\u0627\u0631",
  },
} as const

function readDocumentDirection(fallback: NotificationDirection): NotificationDirection {
  if (typeof document === "undefined") return fallback
  return document.documentElement.dir === "rtl" ? "rtl" : "ltr"
}

/**
 * Tracks the live `<html dir>` attribute. This keeps notifications correct
 * when users switch locale without reloading, even when a provider was seeded
 * from the direction used during SSR.
 */
function useNotificationDirection(): NotificationDirection {
  const providerDirection = useDirection()
  const fallback = providerDirection === "rtl" ? "rtl" : "ltr"
  const [direction, setDirection] = React.useState<NotificationDirection>(fallback)

  React.useEffect(() => {
    const root = document.documentElement
    const updateDirection = () => setDirection(readDocumentDirection(fallback))

    updateDirection()
    const observer = new MutationObserver(updateDirection)
    observer.observe(root, { attributes: true, attributeFilter: ["dir"] })
    return () => observer.disconnect()
  }, [fallback])

  return direction
}

const notificationIcons = {
  success: <CircleCheckIcon aria-hidden="true" className="size-4" />,
  info: <InfoIcon aria-hidden="true" className="size-4" />,
  warning: <TriangleAlertIcon aria-hidden="true" className="size-4" />,
  error: <OctagonXIcon aria-hidden="true" className="size-4" />,
  loading: (
    <Loader2Icon
      aria-hidden="true"
      className="size-4 animate-spin motion-status-spin"
    />
  ),
  close: <XIcon aria-hidden="true" className="size-4" />,
}

const notificationClassNames = {
  toast:
    "cn-toast !rounded-lg !border !border-border !bg-popover !px-4 !py-3 !pe-12 !text-popover-foreground !shadow-lg",
  content: "!min-w-0 !gap-1",
  title: "!text-sm !font-semibold !leading-snug",
  description: "!text-sm !leading-relaxed !text-muted-foreground",
  icon: "!m-0 !mt-0.5",
  closeButton:
    "!size-7 !rounded-md !border-border !bg-background !text-muted-foreground hover:!bg-accent hover:!text-accent-foreground focus-visible:!outline-none focus-visible:!ring-2 focus-visible:!ring-ring",
  actionButton:
    "!h-8 !rounded-md !bg-primary !px-3 !text-xs !font-medium !text-primary-foreground",
  success: "!border-success/40",
  info: "!border-info/40",
  warning: "!border-warning/40",
  error: "!border-danger/40",
  loading: "!border-info/40",
} satisfies NonNullable<NonNullable<ToasterProps["toastOptions"]>["classNames"]>

function AppToaster({
  className,
  closeButton = true,
  expand = true,
  gap = notificationPolicy.gapPx,
  icons,
  mobileOffset = notificationPolicy.mobileViewportOffsetPx,
  offset = notificationPolicy.viewportOffsetPx,
  richColors = false,
  toastOptions,
  visibleToasts = notificationPolicy.maximumVisiblePerChannel,
  ...props
}: AppToasterProps = {}) {
  const { theme } = useTheme()
  const direction = useNotificationDirection()
  const positions = resolveNotificationPositions(direction)
  const copy = notificationA11yCopy[direction === "rtl" ? "ar" : "en"]
  const mergedIcons = { ...notificationIcons, ...icons }
  const mergedToastOptions = {
    ...toastOptions,
    closeButtonAriaLabel: toastOptions?.closeButtonAriaLabel ?? copy.close,
    classNames: {
      ...notificationClassNames,
      ...toastOptions?.classNames,
    },
  }
  const sharedProps = {
    ...props,
    theme,
    dir: direction,
    className: cn("maharaja-notification-toaster group", className),
    closeButton,
    expand,
    gap,
    icons: mergedIcons,
    mobileOffset,
    offset,
    richColors,
    toastOptions: mergedToastOptions,
    visibleToasts,
  } satisfies ToasterProps

  React.useEffect(() => registerNotificationHost(), [])

  return (
    <>
      <Sonner
        {...sharedProps}
        className={cn(
          sharedProps.className,
          "maharaja-notification-alert-toaster",
        )}
        id={ALERT_TOASTER_ID}
        position={positions.alerts}
        hotkey={["altKey", "KeyN"]}
        containerAriaLabel={copy.alerts}
        swipeDirections={[direction === "rtl" ? "left" : "right"]}
      />
      <Sonner
        {...sharedProps}
        className={cn(
          sharedProps.className,
          "maharaja-notification-success-toaster",
        )}
        id={SUCCESS_TOASTER_ID}
        position={positions.success}
        hotkey={["altKey", "KeyS"]}
        containerAriaLabel={copy.success}
        swipeDirections={[direction === "rtl" ? "left" : "right"]}
      />
    </>
  )
}

function makeActionPayload(action?: ToastAction): ExternalToast["action"] {
  if (!action) return undefined
  return {
    label: action.label,
    onClick: () => action.onClick(),
  }
}

function defaultDuration(variant: NotificationVariant, options: ToastOptions) {
  if (options.duration !== undefined) return options.duration
  if (options.persistent === true) return Infinity
  if (options.persistent === false) {
    return variant === "success"
      ? notificationPolicy.successDurationMs
      : notificationPolicy.transientDurationMs
  }
  return variant === "success" ? notificationPolicy.successDurationMs : Infinity
}

function nextNotificationId() {
  notificationSequence += 1
  return `maharaja-notification-${notificationSequence}`
}

function registerNotificationHost() {
  notificationHostCount += 1

  if (notificationHostCount === 1 && pendingNotifications.length > 0) {
    const notifications = pendingNotifications
    pendingNotifications = []
    notifications.forEach(({ publish }) => publish())
  }

  return () => {
    notificationHostCount = Math.max(0, notificationHostCount - 1)
  }
}

function publishWhenHostReady(
  id: string | number,
  publish: () => string | number,
) {
  if (notificationHostCount > 0) return publish()

  // Sonner does not replay events emitted before a Toaster subscribes. Keep
  // early application events in the shared service until the root host is
  // ready, replacing an older pending update that uses the same stable id.
  pendingNotifications = pendingNotifications.filter(
    (notification) => notification.id !== id,
  )
  pendingNotifications.push({ id, publish })
  return id
}

function emitNotification(
  variant: NotificationVariant,
  message: React.ReactNode,
  options: ToastOptions = {},
) {
  const toasterId =
    variant === "success" ? SUCCESS_TOASTER_ID : ALERT_TOASTER_ID
  const id = options.id ?? nextNotificationId()
  const action = options.actions ? (
    <div
      data-slot="notification-actions"
      className="flex flex-wrap items-center gap-2"
    >
      {options.actions}
    </div>
  ) : makeActionPayload(options.action)
  const externalToast: ExternalToast = {
    action,
    closeButton: options.closeButton,
    description: options.description,
    dismissible: options.dismissible ?? true,
    duration: defaultDuration(variant, options),
    icon: options.icon,
    id,
    onAutoClose: () => options.onAutoClose?.(),
    onDismiss: () => options.onDismiss?.(),
    testId: options.testId,
    toasterId,
  }

  return publishWhenHostReady(id, () => {
    switch (variant) {
      case "success":
        return sonnerToast.success(message, externalToast)
      case "info":
        return sonnerToast.info(message, externalToast)
      case "warning":
        return sonnerToast.warning(message, externalToast)
      case "urgent":
        return sonnerToast.error(message, {
          ...externalToast,
          icon:
            options.icon ?? (
              <ShieldAlertIcon aria-hidden="true" className="size-4" />
            ),
        })
      case "loading":
        return sonnerToast.loading(message, externalToast)
      case "error":
        return sonnerToast.error(message, externalToast)
    }
  })
}

const notify = {
  success(message: React.ReactNode, options: ToastOptions = {}) {
    return emitNotification("success", message, options)
  },
  error(message: React.ReactNode, options: ToastOptions = {}) {
    return emitNotification("error", message, options)
  },
  warning(message: React.ReactNode, options: ToastOptions = {}) {
    return emitNotification("warning", message, options)
  },
  info(message: React.ReactNode, options: ToastOptions = {}) {
    return emitNotification("info", message, options)
  },
  urgent(message: React.ReactNode, options: ToastOptions = {}) {
    return emitNotification("urgent", message, options)
  },
  loading(
    message: React.ReactNode,
    options: Omit<ToastOptions, "action" | "actions"> = {},
  ) {
    return emitNotification("loading", message, options)
  },
  dismiss(id?: string | number) {
    pendingNotifications =
      id === undefined
        ? []
        : pendingNotifications.filter(
            (notification) => notification.id !== id,
          )
    return sonnerToast.dismiss(id)
  },
  /** Resolve an alert from business logic without requiring user dismissal. */
  resolve(id: string | number) {
    pendingNotifications = pendingNotifications.filter(
      (notification) => notification.id !== id,
    )
    return sonnerToast.dismiss(id)
  },
}

function notificationSignature(
  variant: NotificationEffectProps["variant"],
  title: React.ReactNode,
  description: React.ReactNode,
) {
  const printable = (value: React.ReactNode) =>
    typeof value === "string" || typeof value === "number"
      ? String(value)
      : value == null
        ? ""
        : "[react-node]"
  return `${variant}:${printable(title)}:${printable(description)}`
}

function readNavigationLocation() {
  if (typeof window === "undefined") return ""
  return `${window.location.pathname}${window.location.search}${window.location.hash}`
}

/**
 * Declarative bridge for server/query/controller state. It renders no DOM and
 * therefore reserves no page space. The same `id` updates an active toast;
 * a user-dismissed notification will not reappear until its state changes.
 * Unmounting during navigation preserves the emitted notification.
 */
function NotificationEffect({
  active = true,
  action,
  actions,
  closeButton,
  description,
  dismissible,
  dismissOnUnmount,
  duration,
  id: suppliedId,
  icon,
  onAutoClose,
  onDismiss,
  persistent,
  preserveOnNavigation = true,
  testId,
  title,
  variant,
}: NotificationEffectProps) {
  const reactId = React.useId()
  const id = suppliedId ?? `notification-${reactId}`
  const emittedIdRef = React.useRef<string | number | undefined>(undefined)
  const dismissedRef = React.useRef(false)
  const signatureRef = React.useRef("")
  const lifecycleGenerationRef = React.useRef(0)
  const signature = notificationSignature(variant, title, description)
  const shouldDismissOnUnmount = dismissOnUnmount ?? variant !== "success"

  React.useEffect(() => {
    if (!active) {
      if (emittedIdRef.current !== undefined) {
        notify.resolve(emittedIdRef.current)
        emittedIdRef.current = undefined
      }
      dismissedRef.current = false
      signatureRef.current = ""
      return
    }

    if (signatureRef.current !== signature) {
      signatureRef.current = signature
      dismissedRef.current = false
    }
    if (dismissedRef.current) return

    const message = title ?? description ?? "Notification"
    const resolvedDescription = title ? description : undefined
    const handleDismiss = () => {
      dismissedRef.current = true
      onDismiss?.()
    }
    const handleAutoClose = () => {
      dismissedRef.current = true
      onAutoClose?.()
    }
    const notificationOptions: ToastOptions = {
      action,
      actions,
      closeButton,
      description: resolvedDescription,
      dismissible,
      duration,
      icon,
      id,
      onAutoClose: handleAutoClose,
      onDismiss: handleDismiss,
      persistent,
      testId,
    }

    // Sonner is event-based and does not replay notifications published
    // before a Toaster subscribes. Deferring this declarative publication by
    // one microtask guarantees that the application-scoped host has completed
    // its effect subscription. It also cancels React Strict Mode's first
    // development-only setup instead of publishing a duplicate that its
    // replayed cleanup can immediately dismiss.
    let cancelled = false
    queueMicrotask(() => {
      if (cancelled) return
      emittedIdRef.current =
        variant === "urgent"
          ? notify.urgent(message, notificationOptions)
          : notify[variant](message, notificationOptions)
    })

    return () => {
      cancelled = true
    }
  }, [
    active,
    action,
    actions,
    closeButton,
    description,
    dismissible,
    duration,
    id,
    icon,
    onAutoClose,
    onDismiss,
    persistent,
    signature,
    testId,
    title,
    variant,
  ])

  React.useEffect(
    () => {
      const locationAtMount = readNavigationLocation()
      lifecycleGenerationRef.current += 1
      const lifecycleGeneration = lifecycleGenerationRef.current

      return () => {
        if (!shouldDismissOnUnmount || emittedIdRef.current === undefined) return

        const emittedId = emittedIdRef.current
        // Next/React may commit the route tree before the browser exposes the
        // new location to every cleanup. Defer one task so navigation can be
        // distinguished from a same-page condition becoming false. React
        // Strict Mode also runs a development-only cleanup/setup cycle; a
        // newer generation means this cleanup is stale and must not dismiss
        // the notification emitted by the current setup.
        window.setTimeout(() => {
          if (lifecycleGenerationRef.current !== lifecycleGeneration) return
          if (
            !preserveOnNavigation ||
            readNavigationLocation() === locationAtMount
          ) {
            notify.resolve(emittedId)
          }
        }, 0)
      }
    },
    [preserveOnNavigation, shouldDismissOnUnmount],
  )

  return null
}

/**
 * Shared feedback for bulk-edit drafts. A stable notification is updated as
 * the count changes, remains present until the draft resolves, and owns the
 * standard Save/Dismiss actions without moving focus away from the editor.
 */
function PendingChangesToast({
  actionsLabel,
  count,
  description,
  dismissLabel,
  id,
  onDismiss,
  onSave,
  saveLabel,
  saving = false,
  savingLabel,
  testId,
  title,
  variant = "info",
}: PendingChangesToastProps) {
  return (
    <NotificationEffect
      active={count > 0}
      variant={variant}
      id={id}
      title={title}
      description={description}
      persistent
      dismissible={false}
      closeButton={false}
      preserveOnNavigation={false}
      testId={testId}
      actions={
        <div
          role={actionsLabel ? "group" : undefined}
          aria-label={actionsLabel}
          className="flex flex-wrap items-center gap-2"
        >
          <Button
            variant="secondary"
            size="sm"
            disabled={saving}
            aria-busy={saving || undefined}
            onClick={onSave}
          >
            {saving ? (
              <Loader2Icon
                aria-hidden="true"
                className="size-3.5 animate-spin motion-status-spin"
              />
            ) : null}
            {saving ? (savingLabel ?? saveLabel) : saveLabel}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={onDismiss}
          >
            {dismissLabel}
          </Button>
        </div>
      }
    />
  )
}

export {
  ALERT_TOASTER_ID,
  AppToaster,
  NotificationEffect,
  PendingChangesToast,
  SUCCESS_TOASTER_ID,
  notify,
}
export type {
  AppToasterProps,
  NotificationEffectProps,
  NotificationVariant,
  PendingChangesToastProps,
  ToastAction,
  ToastOptions,
}
