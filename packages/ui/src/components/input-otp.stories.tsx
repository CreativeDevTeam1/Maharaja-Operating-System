import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "./input-otp"

const meta: Meta<typeof InputOTP> = {
  title: "UI/InputOTP",
  component: InputOTP,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof InputOTP>

function SixDigitSlots({ separator = false }: { separator?: boolean }) {
  return (
    <>
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
        <InputOTPSlot index={2} />
      </InputOTPGroup>
      {separator && <InputOTPSeparator />}
      <InputOTPGroup>
        <InputOTPSlot index={3} />
        <InputOTPSlot index={4} />
        <InputOTPSlot index={5} />
      </InputOTPGroup>
    </>
  )
}

function ControlledOTP() {
  const [value, setValue] = React.useState("")
  return (
    <div className="grid gap-3">
      <InputOTP
        maxLength={6}
        value={value}
        onChange={setValue}
        aria-label="Inventory adjustment verification code"
      >
        <SixDigitSlots />
      </InputOTP>
      <output aria-live="polite">Code length: {value.length}</output>
    </div>
  )
}

export const Default: Story = {
  render: () => <ControlledOTP />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole("textbox", {
      name: "Inventory adjustment verification code",
    })
    await userEvent.type(input, "123456")
    await expect(input).toHaveValue("123456")
    await expect(canvas.getByText("Code length: 6")).toBeVisible()
  },
}

export const WithSeparator: Story = {
  render: (_, context) => (
    <InputOTP
      maxLength={6}
      aria-label={
        context.globals.direction === "rtl"
          ? "رمز التحقق من التسوية"
          : "Adjustment verification code"
      }
    >
      <SixDigitSlots separator />
    </InputOTP>
  ),
}

export const FourDigit: Story = {
  render: () => (
    <InputOTP maxLength={4} aria-label="Approval code">
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
        <InputOTPSlot index={2} />
        <InputOTPSlot index={3} />
      </InputOTPGroup>
    </InputOTP>
  ),
}

export const Disabled: Story = {
  render: () => (
    <InputOTP maxLength={4} disabled aria-label="Disabled approval code">
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
        <InputOTPSlot index={2} />
        <InputOTPSlot index={3} />
      </InputOTPGroup>
    </InputOTP>
  ),
}
