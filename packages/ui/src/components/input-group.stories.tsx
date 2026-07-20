import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"
import { Search, Mail, Lock, Eye, Phone } from "lucide-react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
} from "./input-group"

const meta: Meta<typeof InputGroup> = {
  title: "UI/InputGroup",
  component: InputGroup,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof InputGroup>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-">
        <InputGroupInput
          aria-label={isRtl ? "بحث المخزون" : "Inventory search"}
          placeholder={isRtl ? "ابحث في المخزون…" : "Search inventory…"}
        />
      </InputGroup>
    )
  },
}

export const WithIconStart: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-">
        <InputGroupAddon align="inline-start">
          <InputGroupText><Search /></InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          aria-label={isRtl ? "بحث المخزون" : "Inventory search"}
          placeholder={isRtl ? "بحث…" : "Search…"}
        />
      </InputGroup>
    )
  },
}

export const WithIconEnd: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-">
        <InputGroupInput
          type="email"
          aria-label={isRtl ? "البريد الإلكتروني للمورّد" : "Supplier email"}
          placeholder={isRtl ? "أدخل بريد المورّد" : "Enter supplier email"}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText><Mail /></InputGroupText>
        </InputGroupAddon>
      </InputGroup>
    )
  },
}

function PasswordVisibilityContract({ isRtl }: { isRtl: boolean }) {
  const [visible, setVisible] = React.useState(false)
  return (
    <InputGroup className="w-full max-w-">
      <InputGroupInput
        type={visible ? "text" : "password"}
        aria-label={isRtl ? "كلمة المرور" : "Password"}
        defaultValue="P@ssw0rd!"
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          aria-label={
            isRtl
              ? visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
              : visible ? "Hide password" : "Show password"
          }
          onClick={() => setVisible((current) => !current)}
        >
          <Eye />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

export const WithButtonEnd: Story = {
  render: (_, context) => (
    <PasswordVisibilityContract isRtl={context.globals.direction === "rtl"} />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByLabelText("Password")
    await expect(input).toHaveAttribute("type", "password")
    await userEvent.click(canvas.getByRole("button", { name: "Show password" }))
    await expect(input).toHaveAttribute("type", "text")
    await expect(canvas.getByRole("button", { name: "Hide password" })).toBeVisible()
  },
}

export const WithTextAddon: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-">
        <InputGroupAddon align="inline-start">
          <InputGroupText>GR-</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          aria-label={isRtl ? "رقم استلام البضائع" : "Goods receipt number"}
          placeholder="2026-001"
        />
      </InputGroup>
    )
  },
}

export const WithPhonePrefix: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-">
        <InputGroupAddon align="inline-start">
          <InputGroupText><Phone /><span>+20</span></InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          type="tel"
          aria-label={isRtl ? "هاتف المورّد" : "Supplier phone"}
          placeholder="01XX XXX XXXX"
        />
      </InputGroup>
    )
  },
}

export const WithBlockLabel: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-">
        <InputGroupAddon align="block-start">
          <InputGroupText>{isRtl ? "رمز وحدة القياس" : "Unit code"}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          aria-label={isRtl ? "رمز وحدة القياس" : "Unit code"}
          placeholder={isRtl ? "أدخل الرمز" : "Enter code"}
        />
      </InputGroup>
    )
  },
}

export const WithTextarea: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-">
        <InputGroupAddon align="block-start">
          <InputGroupText>{isRtl ? "سبب التسوية" : "Adjustment reason"}</InputGroupText>
        </InputGroupAddon>
        <InputGroupTextarea
          aria-label={isRtl ? "سبب التسوية" : "Adjustment reason"}
          placeholder={isRtl ? "اكتب السبب…" : "Enter the reason…"}
          rows={4}
        />
      </InputGroup>
    )
  },
}

export const Disabled: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-" data-disabled="true">
        <InputGroupAddon align="inline-start">
          <InputGroupText><Lock /></InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          disabled
          aria-label={isRtl ? "حقل معطّل" : "Disabled input"}
          placeholder={isRtl ? "إدخال معطّل" : "Disabled input"}
        />
      </InputGroup>
    )
  },
}

export const Invalid: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <InputGroup className="w-full max-w-">
        <InputGroupAddon align="inline-start">
          <InputGroupText><Mail /></InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          aria-invalid
          aria-label={isRtl ? "البريد الإلكتروني" : "Email"}
          defaultValue="invalid@"
        />
      </InputGroup>
    )
  },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const t = (en: string, ar: string) => (isRtl ? ar : en)
    return (
      <div className="flex w-full max-w- flex-col gap-3">
        {(["xs", "sm", "default", "lg"] as const).map((size) => (
          <InputGroup key={size} size={size}>
            <InputGroupAddon align="inline-start" size={size}>
              <InputGroupText><Search /></InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              aria-label={t(`${size} search`, `بحث ${size}`)}
              placeholder={t(`${size} search`, `بحث ${size}`)}
            />
          </InputGroup>
        ))}
      </div>
    )
  },
}
