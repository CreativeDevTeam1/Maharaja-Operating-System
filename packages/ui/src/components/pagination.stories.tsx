import type { Meta, StoryObj } from "@storybook/react"
import { within, expect } from "@storybook/test"
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationPrevious, PaginationNext, PaginationEllipsis } from "./pagination"

const meta: Meta<typeof Pagination> = {
  title: "UI/Pagination",
  component: Pagination,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Pagination>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Pagination>
        <PaginationContent>
          <PaginationItem><PaginationPrevious href="#" text={t("Previous", "السابق")} /></PaginationItem>
          <PaginationItem><PaginationLink href="#">1</PaginationLink></PaginationItem>
          <PaginationItem><PaginationLink href="#" isActive>2</PaginationLink></PaginationItem>
          <PaginationItem><PaginationLink href="#">3</PaginationLink></PaginationItem>
          <PaginationItem><PaginationEllipsis /></PaginationItem>
          <PaginationItem><PaginationLink href="#">8</PaginationLink></PaginationItem>
          <PaginationItem><PaginationNext href="#" text={t("Next", "التالي")} /></PaginationItem>
        </PaginationContent>
      </Pagination>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const activeLink = canvas.getByRole("link", { current: "page" })
    await expect(activeLink).toHaveTextContent("2")
  },
}
