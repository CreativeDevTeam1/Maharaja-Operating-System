import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"

import { DataTablePagination } from "./data-table-pagination"

const meta: Meta<typeof DataTablePagination> = {
  title: "Patterns/DataTablePagination",
  component: DataTablePagination,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof DataTablePagination>

function PaginationDemo() {
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const totalItems = 63
  const totalPages = Math.ceil(totalItems / pageSize)

  return (
    <DataTablePagination
      page={page}
      totalPages={totalPages}
      totalItems={totalItems}
      pageSize={pageSize}
      onPageChange={setPage}
      onPageSizeChange={(nextPageSize) => {
        setPageSize(nextPageSize)
        setPage(1)
      }}
    />
  )
}

export const Default: Story = {
  render: () => <PaginationDemo />,
}

export const Empty: Story = {
  args: {
    page: 1,
    totalPages: 1,
    totalItems: 0,
    pageSize: 10,
    onPageChange: () => undefined,
    onPageSizeChange: () => undefined,
  },
}
