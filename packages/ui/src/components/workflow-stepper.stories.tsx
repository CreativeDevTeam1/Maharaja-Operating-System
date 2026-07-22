import type { Meta, StoryObj } from "@storybook/react"

import { WorkflowStepper } from "./workflow-stepper"

const meta = {
  title: "UI/WorkflowStepper",
  component: WorkflowStepper,
  tags: ["autodocs"],
  args: {
    "aria-label": "Production workflow progress",
    currentStep: "consume",
    steps: [
      { id: "create", label: "Create Batch" },
      { id: "stages", label: "Record Stages" },
      { id: "consume", label: "Consume Ingredients" },
      { id: "deviations", label: "Deviations" },
      { id: "finalize", label: "Finalize" },
    ],
  },
} satisfies Meta<typeof WorkflowStepper>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
