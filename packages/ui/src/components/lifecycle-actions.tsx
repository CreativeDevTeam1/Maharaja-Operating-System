"use client"

import * as React from "react"
import { Trash2Icon, UserCheckIcon, UserXIcon } from "lucide-react"

import { cn } from "#lib/utils"
import { Button } from "./button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip"

export type LifecycleAction = "activate" | "deactivate" | "delete"

export type LifecycleActionLabels = {
  activate: string
  deactivate: string
  delete: string
  group: string
}

export type LifecycleActionsProps = {
  isActive: boolean
  labels: LifecycleActionLabels
  onActivate: () => Promise<void> | void
  onDeactivate: () => Promise<void> | void
  onDelete: () => Promise<void> | void
  disabled?: boolean
  pendingAction?: LifecycleAction | null
  canDeleteWhenInactive?: boolean
  className?: string
}

type ActionButtonProps = {
  action: LifecycleAction
  label: string
  disabled: boolean
  pending: boolean
  variant?: React.ComponentProps<typeof Button>["variant"]
  onClick: () => Promise<void> | void
  children: React.ReactNode
}

function ActionButton({
  action,
  label,
  disabled,
  pending,
  variant = "outline",
  onClick,
  children,
}: ActionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">
          <Button
            type="button"
            variant={variant}
            size="icon-sm"
            disabled={disabled}
            aria-label={label}
            aria-busy={pending || undefined}
            data-lifecycle-action={action}
            onClick={() => void onClick()}
          >
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/**
 * A stable action group for active/inactive records.
 *
 * All lifecycle actions remain rendered so table layouts never shift. The
 * component owns the standard enablement rules; consumers only provide labels
 * and mutations.
 */
function LifecycleActions({
  isActive,
  labels,
  onActivate,
  onDeactivate,
  onDelete,
  disabled = false,
  pendingAction = null,
  canDeleteWhenInactive = true,
  className,
}: LifecycleActionsProps) {
  const mutationPending = pendingAction !== null

  return (
    <TooltipProvider>
      <div
        role="group"
        aria-label={labels.group}
        data-slot="lifecycle-actions"
        data-state={isActive ? "active" : "inactive"}
        className={cn("flex w-max items-center gap-1.5", className)}
      >
        <ActionButton
          action="activate"
          label={labels.activate}
          disabled={disabled || isActive || mutationPending}
          pending={pendingAction === "activate"}
          onClick={onActivate}
        >
          <UserCheckIcon aria-hidden="true" />
        </ActionButton>
        <ActionButton
          action="deactivate"
          label={labels.deactivate}
          disabled={disabled || !isActive || mutationPending}
          pending={pendingAction === "deactivate"}
          onClick={onDeactivate}
        >
          <UserXIcon aria-hidden="true" />
        </ActionButton>
        <ActionButton
          action="delete"
          label={labels.delete}
          disabled={disabled || isActive || !canDeleteWhenInactive || mutationPending}
          pending={pendingAction === "delete"}
          variant="destructive"
          onClick={onDelete}
        >
          <Trash2Icon aria-hidden="true" />
        </ActionButton>
      </div>
    </TooltipProvider>
  )
}

export { LifecycleActions }
