"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Separator } from "@maharaja/ui";
import { SectionCard } from "../cards/section-card";

export type OutcomeListProps = {
  /** Card title. Defaults to "System Outcome". */
  title: React.ReactNode;
  /** Icon shown beside the title. */
  icon?: LucideIcon;
  /** One-line description. */
  description?: React.ReactNode;
  /** Stack of `OutcomeRow`s. */
  children: React.ReactNode;
  /** Optional vertically-stacked follow-up buttons rendered below a separator. */
  actions?: React.ReactNode;
};

/**
 * Mirror of `ValidationPanel` for result/approval-status pages.
 *
 * Wraps a stack of `OutcomeRow`s with the same header / separator / action
 * stack rhythm so result panels feel identical to validation panels.
 */
export function OutcomeList({ title, icon = ShieldCheck, description, children, actions }: OutcomeListProps) {
  return (
    <SectionCard icon={icon} title={title} description={description} contentClassName="space-y-2.5">
      {children}
      {actions ? (
        <>
          <Separator className="my-3" />
          <div className="space-y-2">{actions}</div>
        </>
      ) : null}
    </SectionCard>
  );
}
