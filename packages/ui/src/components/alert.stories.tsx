import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, waitFor, within } from "@storybook/test"
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  CircleCheckIcon,
  InfoIcon,
  PackageCheckIcon,
} from "lucide-react"

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertDismiss,
  AlertTitle,
  type AlertVariant,
} from "./alert"
import { Button } from "./button"

const variants: Array<{
  variant: AlertVariant
  icon: React.ElementType
  title: string
  description: string
}> = [
  {
    variant: "default",
    icon: PackageCheckIcon,
    title: "Inventory updated",
    description: "The latest warehouse quantities are ready to review.",
  },
  {
    variant: "info",
    icon: InfoIcon,
    title: "Heads up",
    description: "A new supplier price list is available.",
  },
  {
    variant: "success",
    icon: CircleCheckIcon,
    title: "Receipt saved",
    description: "Goods receipt GR-1048 was posted successfully.",
  },
  {
    variant: "warning",
    icon: AlertTriangleIcon,
    title: "Stock running low",
    description: "Chicken breast is approaching its reorder point.",
  },
  {
    variant: "error",
    icon: AlertCircleIcon,
    title: "Posting failed",
    description: "The stock movement could not be saved.",
  },
  {
    variant: "danger",
    icon: AlertCircleIcon,
    title: "Inventory at risk",
    description: "This batch requires immediate operational attention.",
  },
  {
    variant: "destructive",
    icon: AlertCircleIcon,
    title: "Critical stock level",
    description: "Tomato paste has fallen below the minimum threshold.",
  },
]

const meta = {
  title: "UI/Alert",
  component: Alert,
  subcomponents: { AlertTitle, AlertDescription, AlertAction, AlertDismiss },
  tags: ["autodocs", "alert-validation"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
Alerts communicate inline feedback without interrupting the current workflow.

### Usage
- Choose a semantic variant for meaning; do not use color as the only cue. Pair it with a clear title, message, and an optional Lucide icon.
- Use \`role="alert"\` for urgent, dynamically inserted errors or warnings. Use \`role="status"\` for polite info and success updates. Use \`role="none"\` when static page content does not need a live region.
- Use \`onDismiss\` only when hiding the message will not remove essential instructions. After dismissal, move focus to the control that can restore the alert or to the next logical task.
- Actions stay in document flow and wrap on narrow screens. Logical spacing and alignment mirror automatically in RTL.

### Do
- Keep titles short, explain the consequence, and provide one clear next action when useful.
- Use \`destructive\` for backward compatibility or \`error\`/\`danger\` for new failure states; they share the danger tokens.

### Don't
- Do not use an Alert for transient toast notifications, field-level validation, or confirmation dialogs.
- Do not add raw palette colors, custom shadows, decorative motion, or icon-only meaning.

Alert has no container hover, active, disabled, or loading state. Interactive actions use Button states; loading and disabled examples are included below. Dismiss controls use tokenized focus styles, and global reduced-motion rules suppress decorative transitions.
        `,
      },
    },
  },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "default",
        "info",
        "success",
        "warning",
        "danger",
        "error",
        "destructive",
      ],
      description: "Semantic visual treatment. `destructive` aliases `danger`.",
    },
    role: {
      control: "select",
      options: ["alert", "status", "none"],
      description: "Live-region semantics; choose based on urgency.",
    },
    onDismiss: { action: "dismissed" },
    dismissLabel: { control: "text" },
  },
  args: { variant: "default" },
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <Alert {...args}>
        <InfoIcon />
        <AlertTitle>{isRtl ? "انتبه" : "Heads up"}</AlertTitle>
        <AlertDescription>
          {isRtl
            ? "مخزون صدر الدجاج يقترب من نفاده."
            : "Your stock for Chicken Breast is running low."}
        </AlertDescription>
      </Alert>
    )
  },
  play: async ({ canvasElement }) => {
    const alert = within(canvasElement).getByRole("alert")
    await expect(alert).toHaveAttribute("data-variant", "default")
    await expect(alert).not.toBeEmptyDOMElement()
  },
}

export const Info: Story = {
  render: () => (
    <Alert variant="info" role="status">
      <InfoIcon />
      <AlertTitle>Supplier update</AlertTitle>
      <AlertDescription>A new supplier price list is available.</AlertDescription>
    </Alert>
  ),
}

export const Success: Story = {
  render: () => (
    <Alert variant="success" role="status">
      <CircleCheckIcon />
      <AlertTitle>Receipt saved</AlertTitle>
      <AlertDescription>Goods receipt GR-1048 was posted successfully.</AlertDescription>
    </Alert>
  ),
}

export const Warning: Story = {
  render: () => (
    <Alert variant="warning">
      <AlertTriangleIcon />
      <AlertTitle>Stock running low</AlertTitle>
      <AlertDescription>Chicken breast is approaching its reorder point.</AlertDescription>
    </Alert>
  ),
}

export const Error: Story = {
  render: () => (
    <Alert variant="error">
      <AlertCircleIcon />
      <AlertTitle>Posting failed</AlertTitle>
      <AlertDescription>The stock movement could not be saved.</AlertDescription>
    </Alert>
  ),
}

export const Danger: Story = {
  render: () => (
    <Alert variant="danger">
      <AlertCircleIcon />
      <AlertTitle>Inventory at risk</AlertTitle>
      <AlertDescription>
        This batch requires immediate operational attention.
      </AlertDescription>
    </Alert>
  ),
}

export const Destructive: Story = {
  render: () => (
    <Alert variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>Critical stock level</AlertTitle>
      <AlertDescription>
        Tomato paste has fallen below the minimum threshold.
      </AlertDescription>
    </Alert>
  ),
}

export const AllVariants: Story = {
  render: () => (
    <div className="grid w-full gap-3">
      {variants.map(({ variant, icon: Icon, title, description }) => (
        <Alert
          key={variant}
          variant={variant}
          role={variant === "info" || variant === "success" ? "status" : "alert"}
        >
          <Icon />
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>{description}</AlertDescription>
        </Alert>
      ))}
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "All supported visual variants. `danger` is also supported as the Design System tone name and uses the same tokens as `error` and `destructive`.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByRole("alert")).toHaveLength(5)
    await expect(canvas.getAllByRole("status")).toHaveLength(2)
    await expect(
      Array.from(canvasElement.querySelectorAll("[data-slot='alert']"), (alert) =>
        alert.getAttribute("data-variant"),
      ),
    ).toEqual([
      "default",
      "info",
      "success",
      "warning",
      "error",
      "danger",
      "destructive",
    ])
  },
}

export const WithoutIcon: Story = {
  render: () => (
    <Alert variant="success" role="status">
      <AlertTitle>Changes saved</AlertTitle>
      <AlertDescription>
        Icons are optional because the text and semantic role carry the meaning.
      </AlertDescription>
    </Alert>
  ),
}

export const LongAndMultiLineContent: Story = {
  render: () => (
    <div className="w-full max-w-sm">
      <Alert variant="warning">
        <AlertTriangleIcon />
        <AlertTitle>Several batches need attention before dispatch</AlertTitle>
        <AlertDescription>
          <p>
            Three refrigerated batches will expire within forty-eight hours. Review
            their quantities, storage locations, and destination branches before
            approving today&apos;s dispatch plan.
          </p>
          <p>
            <a href="#batch-review">Open batch review</a> for the complete list.
          </p>
        </AlertDescription>
      </Alert>
    </div>
  ),
  parameters: {
    viewport: { defaultViewport: "mobile" },
    docs: {
      description: {
        story:
          "Long and multi-paragraph content wraps without clipping at mobile widths. Keep production copy concise whenever possible.",
      },
    },
  },
}

export const WithAction: Story = {
  render: () => (
    <div className="w-full max-w-md">
      <Alert variant="info" role="status">
        <InfoIcon />
        <AlertTitle>Update available</AlertTitle>
        <AlertDescription>
          A new version of the supplier price list is ready.
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline">
            Review later
          </Button>
          <Button size="sm">Review now</Button>
        </AlertAction>
      </Alert>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Actions remain in document flow, align to the logical end, and wrap rather than overlap localized or long content.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const review = within(canvasElement).getByRole("button", { name: "Review now" })
    review.focus()
    await expect(review).toHaveFocus()
    await userEvent.keyboard("{Enter}")
  },
}

function DismissibleExample() {
  const [visible, setVisible] = React.useState(true)
  const restoreRef = React.useRef<HTMLButtonElement>(null)

  const dismiss = () => {
    setVisible(false)
    requestAnimationFrame(() => restoreRef.current?.focus())
  }

  return (
    <div className="grid w-full max-w-md gap-3">
      <Button
        ref={restoreRef}
        size="sm"
        variant="outline"
        onClick={() => setVisible(true)}
      >
        Restore alert
      </Button>
      {visible ? (
        <Alert
          variant="warning"
          onDismiss={dismiss}
          dismissLabel="Dismiss low-stock alert"
        >
          <AlertTriangleIcon />
          <AlertTitle>Stock running low</AlertTitle>
          <AlertDescription>
            Chicken breast is approaching its reorder point.
          </AlertDescription>
        </Alert>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          Alert dismissed.
        </p>
      )}
    </div>
  )
}

export const Dismissible: Story = {
  render: () => <DismissibleExample />,
  parameters: {
    docs: {
      description: {
        story:
          "The generated dismiss button has an explicit accessible label. This controlled example returns focus to the restore control after the alert is removed.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const dismiss = canvas.getByRole("button", {
      name: "Dismiss low-stock alert",
    })
    dismiss.focus()
    await expect(dismiss).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(canvas.queryByText("Stock running low")).not.toBeInTheDocument()
    await waitFor(async () => {
      await expect(canvas.getByRole("button", { name: "Restore alert" })).toHaveFocus()
    })
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByText("Stock running low")).toBeInTheDocument()
  },
}

export const ActionStates: Story = {
  render: () => (
    <Alert variant="info" role="status">
      <InfoIcon />
      <AlertTitle>Action states</AlertTitle>
      <AlertDescription>
        Alert itself is informational; contained controls own interaction states.
      </AlertDescription>
      <AlertAction>
        <Button size="sm" variant="outline" disabled>
          Disabled
        </Button>
        <Button size="sm" loading loadingText="Loading">
          Refresh
        </Button>
      </AlertAction>
    </Alert>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Disabled and loading apply to actions, not the Alert container. Button supplies the correct semantics, focus handling, and status announcement.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole("button", { name: "Disabled" })).toBeDisabled()
    await expect(canvas.getByRole("button", { name: /Loading/ })).toBeDisabled()
  },
}

export const RightToLeft: Story = {
  render: () => (
    <div className="w-full max-w-md" dir="rtl" lang="ar">
      <Alert
        variant="warning"
        dismissLabel="إغلاق تنبيه المخزون"
        onDismiss={() => undefined}
      >
        <AlertTriangleIcon />
        <AlertTitle>مخزون منخفض</AlertTitle>
        <AlertDescription>
          مخزون صدر الدجاج يقترب من نقطة إعادة الطلب.
        </AlertDescription>
        <AlertAction>
          <Button size="sm">مراجعة المخزون</Button>
        </AlertAction>
      </Alert>
    </div>
  ),
  globals: { direction: "rtl" },
  parameters: {
    docs: {
      description: {
        story:
          "Logical spacing, icon placement, action alignment, and the dismiss control mirror in RTL without directional overrides.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(getComputedStyle(canvas.getByRole("alert")).direction).toBe("rtl")
    await expect(
      canvas.getByRole("button", { name: "إغلاق تنبيه المخزون" }),
    ).toBeInTheDocument()
  },
}
