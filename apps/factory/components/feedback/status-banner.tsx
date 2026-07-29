"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { NotificationEffect } from "@maharaja/ui";
import type { Tone } from "../../lib/tones";
import { localizeValidationMessage } from "@/lib";

export type StatusBannerTone = Extract<Tone, "info" | "success" | "warning" | "danger">;

const defaultIcons: Record<StatusBannerTone, LucideIcon> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

export type StatusBannerProps = {
  tone: StatusBannerTone;
  title?: React.ReactNode;
  description?: React.ReactNode;
  /**
   * Override the semantic notification icon. The component is retained as a
   * migration adapter; it does not render a page banner.
   */
  icon?: LucideIcon;
  /** Optional notification action row, rendered inside the global toast. */
  actions?: React.ReactNode;
  /** @deprecated Page spacing no longer applies to a global notification. */
  className?: string;
  notificationId?: string | number;
};

/**
 * Compatibility adapter for Factory page state. It publishes into the shared
 * global notification manager and renders no page content or reserved space.
 *
 * New code should import `NotificationEffect` from `@maharaja/ui` directly.
 */
export function StatusBanner({
  tone,
  title,
  description,
  icon,
  actions,
  notificationId,
}: StatusBannerProps) {
  const Icon = icon ?? defaultIcons[tone];
  const localizedDescription = typeof description === "string" ? localizeValidationMessage(description) : description;

  return (
    <NotificationEffect
      id={notificationId}
      variant={tone === "danger" ? "error" : tone}
      title={title}
      description={localizedDescription}
      icon={<Icon aria-hidden="true" className="size-4" />}
      actions={actions}
    />
  );
}
