"use client"

import * as React from "react"
import { useTheme } from "#providers/theme-provider"
import { Toaster as Sonner, toast as sonnerToast, type ToasterProps } from "sonner"
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  ShieldAlertIcon,
  TriangleAlertIcon,
} from "lucide-react"
import {
  ACCESSIBILITY_MESSAGES,
  useLanguagePreference,
} from "#providers/app-preferences-provider"

type ToastAction = {
  label: React.ReactNode
  onClick: () => void
}

type ToastOptions = {
  description?: React.ReactNode
  action?: ToastAction
  duration?: number
  id?: string | number
}

/**
 * App-wide toaster. Position flips to bottom-left in RTL mode so toasts
 * appear on the leading edge in both directions. Mount once in the root layout.
 */
function AppToaster(props: Omit<ToasterProps, "position" | "dir"> = {}) {
  const { theme } = useTheme()
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"

  return (
    <Sonner
      theme={theme}
      dir={isRtl ? "rtl" : "ltr"}
      position={isRtl ? "bottom-left" : "bottom-right"}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin motion-status-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

const DEFAULT_DURATION = 4000

function makeActionPayload(action?: ToastAction) {
  if (!action) return undefined
  return {
    label: action.label as string,
    onClick: () => action.onClick(),
  }
}

const notify = {
  success(message: React.ReactNode, options: ToastOptions = {}) {
    return sonnerToast.success(message, {
      description: options.description,
      duration: options.duration ?? DEFAULT_DURATION,
      id: options.id,
      action: makeActionPayload(options.action),
    })
  },
  error(message: React.ReactNode, options: ToastOptions = {}) {
    return sonnerToast.error(message, {
      description: options.description,
      // Errors stay visible until dismissed unless caller overrides.
      duration: options.duration ?? Infinity,
      id: options.id,
      action: makeActionPayload(options.action),
    })
  },
  warning(message: React.ReactNode, options: ToastOptions = {}) {
    return sonnerToast.warning(message, {
      description: options.description,
      duration: options.duration ?? DEFAULT_DURATION + 2000,
      id: options.id,
      action: makeActionPayload(options.action),
    })
  },
  info(message: React.ReactNode, options: ToastOptions = {}) {
    return sonnerToast.info(message, {
      description: options.description,
      duration: options.duration ?? DEFAULT_DURATION,
      id: options.id,
      action: makeActionPayload(options.action),
    })
  },
  /** Urgent: stays until dismissed, styled like error with a shield icon. */
  urgent(
    message: React.ReactNode,
    options: ToastOptions & { dismissLabel?: string } = {},
  ) {
    const locale =
      typeof document !== "undefined" && document.documentElement.lang === "ar" ? "ar" : "en"
    return sonnerToast.custom(
      (id) => (
        <div className="flex w-[var(--width)] items-start gap-3 rounded-md border border-danger/40 bg-danger/10 px-3 py-2.5 text-danger-foreground shadow-md dark:text-danger-foreground">
          <ShieldAlertIcon className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{message}</p>
            {options.description && (
              <p className="mt-0.5 text-xs text-danger-foreground/90 dark:text-danger-foreground/80">{options.description}</p>
            )}
            {options.action && (
              <button
                type="button"
                className="mt-2 inline-flex items-center rounded-md border border-danger/30 bg-danger/15 px-2 py-1 text-xs font-medium text-danger-foreground hover:bg-danger/25 dark:text-danger-foreground"
                onClick={() => {
                  options.action?.onClick()
                  sonnerToast.dismiss(id)
                }}
              >
                {options.action.label}
              </button>
            )}
          </div>
          <button
            type="button"
            aria-label={options.dismissLabel ?? ACCESSIBILITY_MESSAGES[locale].dismiss}
            className="text-danger-foreground/80 transition-colors hover:text-danger-foreground"
            onClick={() => sonnerToast.dismiss(id)}
          >
            ×
          </button>
        </div>
      ),
      {
        duration: options.duration ?? Infinity,
        id: options.id,
      },
    )
  },
  loading(message: React.ReactNode, options: Omit<ToastOptions, "action"> = {}) {
    return sonnerToast.loading(message, {
      description: options.description,
      duration: options.duration ?? Infinity,
      id: options.id,
    })
  },
  dismiss(id?: string | number) {
    return sonnerToast.dismiss(id)
  },
}

export { AppToaster, notify }
export type { ToastOptions, ToastAction }
