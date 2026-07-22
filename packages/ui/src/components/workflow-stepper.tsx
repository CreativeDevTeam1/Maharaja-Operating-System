import * as React from "react"
import { CheckIcon } from "lucide-react"

import { cn } from "#lib/utils"

type WorkflowStep = {
  id: string
  label: React.ReactNode
}

type WorkflowStepperProps = Omit<React.ComponentProps<"ol">, "children"> & {
  steps: WorkflowStep[]
  currentStep: string
}

/**
 * Shared progress indicator for compact multi-step workflows.
 *
 * The ordered-list semantics, current-step announcement, logical layout,
 * responsive overflow, and Design System state tokens stay consistent for
 * page, Popover, Sheet, and Dialog workflows.
 */
function WorkflowStepper({
  steps,
  currentStep,
  className,
  tabIndex = 0,
  ...props
}: WorkflowStepperProps) {
  const currentIndex = Math.max(0, steps.findIndex((step) => step.id === currentStep))

  return (
    <ol
      data-slot="workflow-stepper"
      tabIndex={tabIndex}
      className={cn("flex min-w-0 items-center gap-1 overflow-x-auto rounded-sm py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      {...props}
    >
      {steps.map((step, index) => {
        const complete = index < currentIndex
        const active = index === currentIndex

        return (
          <li
            key={step.id}
            data-state={complete ? "complete" : active ? "active" : "pending"}
            aria-current={active ? "step" : undefined}
            className="flex shrink-0 items-center gap-1"
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-motion-interactive",
                complete && "bg-success text-success-foreground",
                active && "bg-primary text-primary-foreground",
                !complete && !active && "bg-muted text-muted-foreground",
              )}
            >
              {complete ? <CheckIcon className="size-3.5" /> : index + 1}
            </span>
            <span className={cn("whitespace-nowrap text-xs", active ? "font-semibold text-foreground" : "text-muted-foreground")}>
              {step.label}
            </span>
            {index < steps.length - 1 ? (
              <span aria-hidden="true" className={cn("h-px w-4 shrink-0 transition-colors duration-motion-interactive", complete ? "bg-success" : "bg-border")} />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

export { WorkflowStepper }
export type { WorkflowStep, WorkflowStepperProps }
