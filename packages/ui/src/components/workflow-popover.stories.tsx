import type { Meta, StoryObj } from "@storybook/react"
import { Button } from "./button"
import { Input } from "./input"
import { Popover, PopoverTrigger } from "./popover"
import { WorkflowPopoverContent } from "./workflow-popover"

const meta: Meta<typeof WorkflowPopoverContent> = {
  title: "UI/WorkflowPopover",
  component: WorkflowPopoverContent,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Responsive, accessible Popover shell for contextual multi-step forms. It owns hierarchy and scrolling while feature modules supply their established workflow content.",
      },
    },
  },
}

export default meta
type Story = StoryObj<typeof WorkflowPopoverContent>

export const Default: Story = {
  render: () => (
    <Popover modal defaultOpen>
      <PopoverTrigger asChild>
        <Button>Create production batch</Button>
      </PopoverTrigger>
      <WorkflowPopoverContent
        title="Create production batch"
        description="Complete the operational details without leaving the batch directory."
        closeLabel="Close production workflow"
        onClose={() => undefined}
        align="end"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-medium">
            Recipe
            <Input placeholder="Select a recipe" />
          </label>
          <label className="grid gap-1.5 text-xs font-medium">
            Planned output
            <Input type="number" placeholder="0" />
          </label>
        </div>
      </WorkflowPopoverContent>
    </Popover>
  ),
  parameters: { ar: { title: "إنشاء دفعة إنتاج" } },
}

export const LongWorkflow: Story = {
  render: () => (
    <Popover modal defaultOpen>
      <PopoverTrigger asChild>
        <Button variant="outline">Resume batch</Button>
      </PopoverTrigger>
      <WorkflowPopoverContent
        title="Resume production batch"
        description="Continue batch PB-1042 from its latest completed stage."
        closeLabel="Close production workflow"
        onClose={() => undefined}
      >
        <div className="space-y-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-20 rounded-lg border border-border bg-muted/20" />
          ))}
        </div>
      </WorkflowPopoverContent>
    </Popover>
  ),
}
