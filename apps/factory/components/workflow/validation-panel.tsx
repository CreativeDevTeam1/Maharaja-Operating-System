"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { Separator } from "@maharaja/ui";
import type { LucideIcon } from "lucide-react";
import { SectionCard } from "../cards/section-card";

export type ValidationPanelProps = {
  /** Card title. Defaults to "Validation States" — override per page. */
  title: React.ReactNode;
  /** Icon shown beside the title. Defaults to `ShieldCheck`. */
  icon?: LucideIcon;
  /** One-line description. */
  description?: React.ReactNode;
  /** Stack of `ValidationItem`s. */
  children: React.ReactNode;
  /** Footer alert (`StatusBanner`) shown above the action buttons. */
  banner?: React.ReactNode;
  /** Stack of action buttons rendered below a separator. */
  actions?: React.ReactNode;
};

/**
 * Card that lists `ValidationItem`s for a form, followed by an optional
 * banner and a vertical stack of action buttons.
 *
 * Use this for the right-hand panel on every form workflow (record
 * dispatch, inventory adjustment, employee consumption, etc.). The action
 * buttons should be passed as plain `Button`s with `className="w-full gap-1.5"`.
 */
export function ValidationPanel({
  title,
  icon = ShieldCheck,
  description,
  children,
  banner,
  actions,
}: ValidationPanelProps) {
  return (
    <SectionCard icon={icon} title={title} description={description} contentClassName="space-y-2.5">
      {children}
      {banner ? <div className="pt-2">{banner}</div> : null}
      {actions ? (
        <>
          <Separator className="my-3" />
          <div className="space-y-2">{actions}</div>
        </>
      ) : null}
    </SectionCard>
  );
}
