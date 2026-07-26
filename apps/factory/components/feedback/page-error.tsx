"use client";

import { NotificationEffect } from "@maharaja/ui";

export type PageErrorProps = {
  /** Error details announced by the global notification region. */
  message: React.ReactNode;
  /** Optional concise notification title. */
  title?: React.ReactNode;
};

/**
 * Full-page loading failure published through the global persistent alert
 * channel. It intentionally renders no banner and reserves no page space.
 */
export function PageError({ title, message }: PageErrorProps) {
  return (
    <NotificationEffect
      variant="error"
      title={title}
      description={message}
    />
  );
}
