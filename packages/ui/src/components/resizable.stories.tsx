import type { Meta, StoryObj } from "@storybook/react"
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "./resizable"

const meta: Meta<typeof ResizablePanelGroup> = {
  title: "UI/Resizable",
  component: ResizablePanelGroup,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof ResizablePanelGroup>

export const Horizontal: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ResizablePanelGroup direction="horizontal" className="h-48 w-[480px] rounded-lg border">
        <ResizablePanel defaultSize={40}>
          <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">
            {t("List panel", "لوحة القائمة")}
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">
            {t("Detail panel", "لوحة التفاصيل")}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    )
  },
}

export const Vertical: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <ResizablePanelGroup direction="vertical" className="h-64 w-80 rounded-lg border">
        <ResizablePanel defaultSize={40}>
          <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">
            {t("Top panel", "اللوحة العلوية")}
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center p-4 text-sm text-muted-foreground">
            {t("Bottom panel", "اللوحة السفلية")}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    )
  },
}
