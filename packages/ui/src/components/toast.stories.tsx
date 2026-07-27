import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, screen, userEvent, within } from "@storybook/test"

import { Button } from "./button"
import {
  AppToaster,
  NotificationEffect,
  PendingChangesToast,
  notify,
} from "./toast"

function NotificationStory({
  children,
}: {
  children: React.ReactNode
}) {
  React.useEffect(() => () => {
    notify.dismiss()
  }, [])

  return (
    <>
      <AppToaster />
      <div className="flex max-w-2xl flex-wrap gap-2">{children}</div>
    </>
  )
}

const meta = {
  title: "UI/AppToaster",
  component: AppToaster,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component: `
The single Maharaja notification manager. Mount \`AppToaster\` once in the
application root and publish through \`notify\` or \`NotificationEffect\`.

- Error, urgent, warning, and information notifications use the persistent
  top-end channel. Resolve them with \`notify.resolve(id)\` or let a declarative
  condition clear without leaving its current route.
- Success confirmations use the temporary bottom-end channel and auto-dismiss.
- End resolves to right in LTR and left in RTL from the live document direction.
- The application-scoped host preserves active notifications and their timers
  while route content unmounts.
- Notifications stack independently, pause auto-dismiss while hovered, expose
  localized close buttons, and are reachable with Alt+N (alerts) or Alt+S
  (successes).
        `,
      },
    },
  },
} satisfies Meta<typeof AppToaster>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (_, context) => {
    const rtl = context.globals.direction === "rtl"
    return (
      <NotificationStory>
        <Button
          onClick={() =>
            notify.success(
              rtl
                ? "\u062a\u0645 \u062d\u0641\u0638 \u0627\u0633\u062a\u0644\u0627\u0645 \u0627\u0644\u0628\u0636\u0627\u0639\u0629"
                : "Goods receipt saved",
              { testId: "default-success" },
            )
          }
        >
          {rtl ? "\u0646\u062c\u0627\u062d" : "Success"}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            notify.warning(
              rtl
                ? "\u062f\u0641\u0639\u0629 \u062a\u0642\u062a\u0631\u0628 \u0645\u0646 \u0627\u0644\u0627\u0646\u062a\u0647\u0627\u0621"
                : "Batch nearing expiry",
              { testId: "default-warning" },
            )
          }
        >
          {rtl ? "\u062a\u062d\u0630\u064a\u0631" : "Warning"}
        </Button>
        <Button
          variant="destructive"
          onClick={() =>
            notify.error(
              rtl
                ? "\u062a\u0639\u0630\u0631 \u062d\u0641\u0638 \u062d\u0631\u0643\u0629 \u0627\u0644\u0645\u062e\u0632\u0648\u0646"
                : "Stock movement could not be saved",
              { testId: "default-error" },
            )
          }
        >
          {rtl ? "\u062e\u0637\u0623" : "Error"}
        </Button>
      </NotificationStory>
    )
  },
  play: async ({ canvasElement, globals }) => {
    const label = globals.direction === "rtl" ? "\u0646\u062c\u0627\u062d" : "Success"
    const message =
      globals.direction === "rtl"
        ? "\u062a\u0645 \u062d\u0641\u0638 \u0627\u0633\u062a\u0644\u0627\u0645 \u0627\u0644\u0628\u0636\u0627\u0639\u0629"
        : "Goods receipt saved"
    await userEvent.click(within(canvasElement).getByRole("button", { name: label }))
    await expect(await screen.findByText(message)).toBeInTheDocument()
  },
}

export const SuccessNotification: Story = {
  render: () => (
    <NotificationStory>
      <Button
        onClick={() =>
          notify.success("Approval completed", {
            description: "Request APR-2048 moved to the approved queue.",
            testId: "success-notification",
          })
        }
      >
        Complete approval
      </Button>
    </NotificationStory>
  ),
}

export const WarningNotification: Story = {
  render: () => (
    <NotificationStory>
      <Button
        variant="outline"
        onClick={() =>
          notify.warning("Stock is below its reorder threshold", {
            description: "Cardamom requires replenishment before the next batch.",
            testId: "warning-notification",
          })
        }
      >
        Show warning
      </Button>
    </NotificationStory>
  ),
}

export const ErrorNotification: Story = {
  render: () => (
    <NotificationStory>
      <Button
        variant="destructive"
        onClick={() =>
          notify.error("Finance export failed", {
            description: "The receipt is saved, but its invoice must be retried.",
            testId: "error-notification",
          })
        }
      >
        Show error
      </Button>
    </NotificationStory>
  ),
}

export const InformationNotification: Story = {
  render: () => (
    <NotificationStory>
      <Button
        variant="secondary"
        onClick={() =>
          notify.info("Recovered draft available", {
            description: "Review the recovered values before submitting.",
            testId: "information-notification",
          })
        }
      >
        Show information
      </Button>
    </NotificationStory>
  ),
}

export const MultipleStackedNotifications: Story = {
  render: () => (
    <NotificationStory>
      <Button
        onClick={() => {
          notify.warning("Batch B-104 is near expiry", {
            id: "stack-warning",
            testId: "stack-warning",
          })
          notify.error("Finance export failed", {
            id: "stack-error",
            testId: "stack-error",
          })
          notify.info("Maintenance starts at 18:00", {
            id: "stack-info",
            testId: "stack-info",
          })
          notify.success("Record updated", {
            id: "stack-success-one",
            testId: "stack-success-one",
          })
          notify.success("Request submitted", {
            id: "stack-success-two",
            testId: "stack-success-two",
          })
        }}
      >
        Show stacked notifications
      </Button>
    </NotificationStory>
  ),
}

export const PersistentAndAutoDismiss: Story = {
  render: () => (
    <NotificationStory>
      <Button
        onClick={() => {
          notify.urgent("Production line safety check required", {
            id: "persistent-alert",
            testId: "persistent-alert",
          })
          notify.success("Checklist saved", {
            duration: 1_500,
            id: "temporary-success",
            testId: "temporary-success",
          })
        }}
      >
        Compare lifetimes
      </Button>
    </NotificationStory>
  ),
}

export const DeclarativePageAlert: Story = {
  render: () => (
    <NotificationStory>
      <NotificationEffect
        id="page-health-alert"
        variant="warning"
        title="Inventory synchronization is delayed"
        description="The page remains usable while the next synchronization is attempted."
        testId="declarative-page-alert"
      />
      <span className="text-sm text-muted-foreground">
        The notification reserves no page space.
      </span>
    </NotificationStory>
  ),
}

function AggregatedPendingChangesDemo({ rtl }: { rtl: boolean }) {
  const [count, setCount] = React.useState(0)
  const [saving, setSaving] = React.useState(false)

  const copy = rtl
    ? {
        actions: "إجراءات التغييرات المعلّقة",
        add: "إضافة تغيير صلاحية",
        description: "احفظ مسودة الصلاحيات أو تجاهلها.",
        dismiss: "تجاهل",
        one: "تغيير واحد معلّق",
        other: (value: number) => `${value} تغييرات معلّقة`,
        revert: "التراجع عن تغيير صلاحية",
        save: "حفظ التغييرات",
        saving: "جارٍ حفظ التغييرات…",
      }
    : {
        actions: "Pending change actions",
        add: "Add permission change",
        description: "Save or dismiss the permission draft.",
        dismiss: "Dismiss",
        one: "1 pending change",
        other: (value: number) => `${value} pending changes`,
        revert: "Revert permission change",
        save: "Save changes",
        saving: "Saving changes…",
      }

  function save() {
    if (saving || count === 0) return
    setSaving(true)
    window.setTimeout(() => {
      setCount(0)
      setSaving(false)
    }, 100)
  }

  return (
    <NotificationStory>
      <PendingChangesToast
        id="storybook-pending-changes"
        testId="storybook-pending-changes"
        count={count}
        title={count === 1 ? copy.one : copy.other(count)}
        description={copy.description}
        saveLabel={copy.save}
        savingLabel={copy.saving}
        dismissLabel={copy.dismiss}
        actionsLabel={copy.actions}
        saving={saving}
        onSave={save}
        onDismiss={() => setCount(0)}
      />
      <Button onClick={() => setCount((current) => current + 1)}>
        {copy.add}
      </Button>
      <Button
        variant="outline"
        disabled={count === 0}
        onClick={() => setCount((current) => Math.max(0, current - 1))}
      >
        {copy.revert}
      </Button>
      <output data-testid="pending-count" className="self-center text-sm">
        {count}
      </output>
    </NotificationStory>
  )
}

export const AggregatedPendingChanges: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The reusable bulk-edit pattern updates one stable, persistent toast as a draft changes. Saving or dismissing resolves the notification and resets the count.",
      },
    },
  },
  render: (_, context) => (
    <AggregatedPendingChangesDemo rtl={context.globals.direction === "rtl"} />
  ),
}

function HostReadinessQueueDemo() {
  React.useLayoutEffect(() => {
    notify.warning("Provider readiness restored", {
      description:
        "This event was published before the Sonner host subscribed and was safely queued.",
      id: "provider-readiness-regression",
      testId: "provider-readiness-regression",
    })
  }, [])

  React.useEffect(() => () => {
    notify.dismiss("provider-readiness-regression")
  }, [])

  return (
    <>
      <AppToaster />
      <span className="text-sm text-muted-foreground">
        Early notification events are retained until the global host is ready.
      </span>
    </>
  )
}

export const ProviderReadinessQueue: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Regression coverage for an event dispatched before Sonner subscribes. The shared manager queues it and publishes it once the single global host is ready.",
      },
    },
  },
  render: () => (
    <React.StrictMode>
      <HostReadinessQueueDemo />
    </React.StrictMode>
  ),
}

function DeclarativeSuccessCleanupDemo() {
  const [saved, setSaved] = React.useState(false)

  const save = () => {
    setSaved(true)
    window.setTimeout(() => setSaved(false), 50)
  }

  return (
    <NotificationStory>
      {saved ? (
        <NotificationEffect
          id="declarative-success-cleanup"
          variant="success"
          title="Approval recorded"
          duration={1_000}
          testId="declarative-success-cleanup"
        />
      ) : null}
      <Button onClick={save}>Save and clear page state</Button>
    </NotificationStory>
  )
}

export const DeclarativeSuccessCleanup: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A declarative success keeps its auto-dismiss lifetime even when the page clears the short-lived success condition that created it.",
      },
    },
  },
  render: () => <DeclarativeSuccessCleanupDemo />,
}

export const ApprovalQueueAction: Story = {
  render: (_, context) => {
    const rtl = context.globals.direction === "rtl"
    return (
      <NotificationStory>
        <Button
          onClick={() =>
            notify.warning(
              rtl
                ? "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0627\u062a: 12 \u0637\u0644\u0628\u0627\u064b"
                : "Approval Queue: 12 requests",
              {
                actions: (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(event) => event.preventDefault()}
                  >
                    {rtl ? "\u0645\u0631\u0627\u062c\u0639\u0629 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0627\u062a" : "Review approvals"}
                  </Button>
                ),
                description: rtl
                  ? "\u062a\u062a\u0636\u0645\u0646 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644 \u0637\u0644\u0628\u0627\u062a \u0637\u0648\u064a\u0644\u0629 \u0648\u0645\u0631\u062a\u0641\u0639\u0629 \u0627\u0644\u0645\u062e\u0627\u0637\u0631 \u062a\u062a\u0637\u0644\u0628 \u0645\u0631\u0627\u062c\u0639\u0629 \u062a\u0634\u063a\u064a\u0644\u064a\u0629 \u0642\u0628\u0644 \u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u062e\u0632\u0648\u0646 \u0623\u0648 \u0627\u0644\u062a\u0643\u0644\u0641\u0629."
                  : "The work queue contains long, high-risk requests that require operational review before stock or cost is changed.",
                id: "approval-queue-layout",
                testId: "approval-queue-layout",
              },
            )
          }
        >
          {rtl ? "\u0639\u0631\u0636 \u062a\u0646\u0628\u064a\u0647 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0627\u062a" : "Show approval alert"}
        </Button>
      </NotificationStory>
    )
  },
}

function NavigationPersistenceDemo() {
  const [route, setRoute] = React.useState<"queue" | "inventory">("queue")
  const initialUrlRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    initialUrlRef.current = window.location.href
    return () => {
      if (initialUrlRef.current) {
        window.history.replaceState(window.history.state, "", initialUrlRef.current)
      }
    }
  }, [])

  const navigate = () => {
    window.history.pushState(
      window.history.state,
      "",
      `${window.location.pathname}?storybook-route=inventory`,
    )
    setRoute("inventory")
  }

  return (
    <NotificationStory>
      {route === "queue" ? (
        <>
          <NotificationEffect
            id="route-persistent-alert"
            variant="warning"
            title="Approval SLA is at risk"
            description="This alert remains visible when the route content changes."
            testId="route-persistent-alert"
          />
          <Button
            onClick={() => {
              notify.success("Approval recorded", {
                duration: 1_500,
                id: "route-persistent-success",
                testId: "route-persistent-success",
              })
              navigate()
            }}
          >
            Navigate to inventory
          </Button>
        </>
      ) : (
        <span data-testid="simulated-route" className="text-sm text-muted-foreground">
          Inventory route content
        </span>
      )}
    </NotificationStory>
  )
}

export const NavigationPersistence: Story = {
  render: () => <NavigationPersistenceDemo />,
}
