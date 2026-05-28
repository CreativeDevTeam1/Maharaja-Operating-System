import type { Meta, StoryObj } from "@storybook/react"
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
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupInput placeholder={isRtl ? "اكتب شيئاً..." : "Type something..."} />
      </InputGroup>
    )
  },
}

export const WithIconStart: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupAddon align="inline-start">
          <InputGroupText><Search /></InputGroupText>
        </InputGroupAddon>
        <InputGroupInput placeholder={isRtl ? "بحث..." : "Search..."} />
      </InputGroup>
    )
  },
}

export const WithIconEnd: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupInput placeholder={isRtl ? "أدخل بريدك الإلكتروني" : "Enter your email"} />
        <InputGroupAddon align="inline-end">
          <InputGroupText><Mail /></InputGroupText>
        </InputGroupAddon>
      </InputGroup>
    )
  },
}

export const WithButtonEnd: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupInput type="password" placeholder={isRtl ? "أدخل كلمة المرور" : "Enter password"} />
        <InputGroupAddon align="inline-end">
          <InputGroupButton aria-label={isRtl ? "إظهار كلمة المرور" : "Show password"}><Eye /></InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    )
  },
}

export const WithTextAddon: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupAddon align="inline-start">
          <InputGroupText>{isRtl ? "https://" : "https://"}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput placeholder={isRtl ? "موقعك.com" : "yoursite.com"} />
      </InputGroup>
    )
  },
}

export const WithPhonePrefix: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupAddon align="inline-start">
          <InputGroupText><Phone /><span>{isRtl ? "+966" : "+1"}</span></InputGroupText>
        </InputGroupAddon>
        <InputGroupInput type="tel" placeholder={isRtl ? "05XX XXX XXXX" : "(555) 000-0000"} />
      </InputGroup>
    )
  },
}

export const WithBlockLabel: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupAddon align="block-start">
          <InputGroupText>{isRtl ? "اسم المستخدم" : "Username"}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput placeholder={isRtl ? "أدخل اسم المستخدم" : "Enter username"} />
      </InputGroup>
    )
  },
}

export const WithTextarea: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupAddon align="block-start">
          <InputGroupText>{isRtl ? "الرسالة" : "Message"}</InputGroupText>
        </InputGroupAddon>
        <InputGroupTextarea placeholder={isRtl ? "اكتب رسالتك..." : "Write your message..."} rows={4} />
      </InputGroup>
    )
  },
}

export const Disabled: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80" data-disabled="true">
        <InputGroupAddon align="inline-start">
          <InputGroupText><Lock /></InputGroupText>
        </InputGroupAddon>
        <InputGroupInput disabled placeholder={isRtl ? "إدخال معطّل" : "Disabled input"} />
      </InputGroup>
    )
  },
}

export const Invalid: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    return (
      <InputGroup className="w-80">
        <InputGroupAddon align="inline-start">
          <InputGroupText><Mail /></InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-invalid aria-label={isRtl ? "البريد الإلكتروني" : "Email"} value={isRtl ? "بريد@غير صحيح" : "invalid@"} />
      </InputGroup>
    )
  },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-3 w-80">
        <InputGroup size="xs">
          <InputGroupAddon align="inline-start" size="xs">
            <InputGroupText><Search /></InputGroupText>
          </InputGroupAddon>
          <InputGroupInput placeholder={t("Extra small", "صغير جداً")} />
        </InputGroup>

        <InputGroup size="sm">
          <InputGroupAddon align="inline-start" size="sm">
            <InputGroupText><Search /></InputGroupText>
          </InputGroupAddon>
          <InputGroupInput placeholder={t("Small", "صغير")} />
        </InputGroup>

        <InputGroup size="default">
          <InputGroupAddon align="inline-start" size="default">
            <InputGroupText><Search /></InputGroupText>
          </InputGroupAddon>
          <InputGroupInput placeholder={t("Default", "عادي")} />
        </InputGroup>

        <InputGroup size="lg">
          <InputGroupAddon align="inline-start" size="lg">
            <InputGroupText><Search /></InputGroupText>
          </InputGroupAddon>
          <InputGroupInput placeholder={t("Large", "كبير")} />
        </InputGroup>
      </div>
    )
  },
}
