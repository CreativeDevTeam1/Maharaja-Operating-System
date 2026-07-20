import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, waitFor, within } from "@storybook/test"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "./carousel"
import { Card, CardContent, CardHeader, CardTitle } from "./card"

const meta = {
  title: "UI/Carousel",
  component: Carousel,
  tags: ["autodocs"],
} satisfies Meta<typeof Carousel>

export default meta
type Story = StoryObj<typeof meta>

export const OperationalAlerts: Story = {
  render: (_, context) => {
    const rtl = context.globals.direction === "rtl"
    const alerts = rtl
      ? ["مخزون منخفض", "دفعة تقترب من الانتهاء", "ارتفاع متوسط التكلفة المرجح"]
      : ["Low stock", "Batch nearing expiry", "Weighted average cost spike"]
    return (
      <div className="w-full px-12">
        <Carousel
          className="mx-auto w-full max-w-md"
          opts={{ direction: rtl ? "rtl" : "ltr" }}
          aria-label={rtl ? "تنبيهات التشغيل" : "Operational alerts"}
        >
          <CarouselContent>
            {alerts.map((alert, index) => (
              <CarouselItem
                key={alert}
                aria-label={`${index + 1} of ${alerts.length}: ${alert}`}
              >
                <Card>
                  <CardHeader><CardTitle>{alert}</CardTitle></CardHeader>
                  <CardContent className="font-mono text-sm">ALERT-{index + 1}</CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </div>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole("region", { name: "Operational alerts" }),
    ).toBeVisible()
    const previous = canvas.getByRole("button", { name: "Previous slide" })
    const next = canvas.getByRole("button", { name: "Next slide" })
    await expect(previous).toBeDisabled()
    await waitFor(() => expect(next).toBeEnabled())
    next.focus()
    await userEvent.keyboard("{ArrowRight}")
    await waitFor(() => expect(previous).toBeEnabled())
  },
}

export const Vertical: Story = {
  render: () => (
    <div className="h-72 px-12 py-12">
      <Carousel orientation="vertical" className="mx-auto h-48 w-full max-w-" aria-label="Production status">
        <CarouselContent className="h-48">
          {["Planned", "In progress", "Completed"].map((status, index) => (
            <CarouselItem key={status} aria-label={`${index + 1} of 3: ${status}`}>
              <Card className="h-40">
                <CardContent className="flex h-full items-center justify-center">{status}</CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  ),
}
