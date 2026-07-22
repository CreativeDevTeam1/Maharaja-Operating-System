import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@maharaja/ui";
import type { Tone } from "../../lib/tones";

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
   * Override the default icon for the tone. The default icons are:
   * info → Info, success → CheckCircle2, warning → AlertTriangle, danger → AlertCircle.
   */
  icon?: LucideIcon;
  /**
   * Optional trailing content for the banner — typically a button row or link.
   */
  actions?: React.ReactNode;
  className?: string;
};

/**
 * Page-level status banner that summarises a notable state (waiting for
 * approval, validation failure, finance push failure, escalation warning, etc.).
 *
 * Use this directly under the `PageHeader`. Stick to a single banner per state;
 * stack only when each banner is independently meaningful.
 */
export function StatusBanner({ tone, title, description, icon, actions, className }: StatusBannerProps) {
  const Icon = icon ?? defaultIcons[tone];
  return (
    <Alert
      variant={tone}
      role={tone === "info" || tone === "success" ? "status" : "alert"}
      className={className}
    >
      <Icon className="size-4" />
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      {description ? <AlertDescription>{description}</AlertDescription> : null}
      {actions ? <AlertAction className="justify-start">{actions}</AlertAction> : null}
    </Alert>
  );
}
