import type { Meta, StoryObj } from "@storybook/react"
import { expect, screen, userEvent, within } from "@storybook/test"
import {
  Item,
  ItemMedia,
  ItemContent,
  ItemTitle,
  ItemDescription,
  ItemActions,
  ItemGroup,
} from "./item"
import { Button } from "./button"
import { DetailsDialogGrid, DetailsDialogItem, ViewDetailsDialog } from "./details-dialog"
import { PackageIcon } from "lucide-react"

const meta: Meta<typeof Item> = {
  title: "UI/Item",
  component: Item,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Item>

function InventoryItem({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <>
      <ItemMedia variant="icon"><PackageIcon /></ItemMedia>
      <ItemContent>
        <ItemTitle>{title}</ItemTitle>
        <ItemDescription>{description}</ItemDescription>
      </ItemContent>
    </>
  )
}

export const Default: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <Item className="w-full max-w-">
        <InventoryItem
          title={isRtl ? "صدور دجاج" : "Chicken Breast"}
          description={isRtl ? "SKU-001 · متوفر 25 كجم" : "SKU-001 · 25 kg in stock"}
        />
      </Item>
    )
  },
}

export const WithActions: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    return (
      <Item variant="outline" className="w-full max-w-">
        <InventoryItem
          title={isRtl ? "لحم بقري" : "Beef Tenderloin"}
          description={isRtl ? "SKU-002 · متبقي 12 كجم" : "SKU-002 · 12 kg remaining"}
        />
        <ItemActions>
          <ViewDetailsDialog
            trigger={<Button variant="ghost" size="sm">{isRtl ? "عرض" : "View"}</Button>}
            title={isRtl ? "تفاصيل الصنف" : "Item details"}
            description="SKU-002"
            closeLabel={isRtl ? "إغلاق التفاصيل" : "Close details"}
            dir={isRtl ? "rtl" : "ltr"}
          >
            <DetailsDialogGrid>
              <DetailsDialogItem label={isRtl ? "الصنف" : "SKU"} value="SKU-002" />
              <DetailsDialogItem label={isRtl ? "الكمية" : "Quantity"} value={isRtl ? "12 كجم" : "12 kg"} />
            </DetailsDialogGrid>
          </ViewDetailsDialog>
        </ItemActions>
      </Item>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole("button", { name: "View" })
    button.focus()
    await userEvent.keyboard("{Enter}")
    const dialog = await screen.findByRole("dialog", { name: "Item details" })
    await expect(dialog).toBeVisible()
    await userEvent.keyboard("{Escape}")
    await expect(button).toHaveFocus()
  },
}

export const AsChildLink: Story = {
  render: () => (
    <Item asChild variant="outline" className="w-full max-w-">
      <a href="#sku-001">
        <InventoryItem
          title="Chicken Breast"
          description="Open the SKU stock record"
        />
      </a>
    </Item>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const link = canvas.getByRole("link", { name: /Chicken Breast/i })
    link.focus()
    await expect(link).toHaveFocus()
    await expect(link).toHaveAttribute("href", "#sku-001")
  },
}

export const Group: Story = {
  render: (_, context) => {
    const isRtl = context.globals.direction === "rtl"
    const items = [
      { sku: "SKU-001", en: "Chicken Breast", ar: "صدور دجاج", qty: "25 kg" },
      { sku: "SKU-002", en: "Beef Tenderloin", ar: "لحم بقري", qty: "12 kg" },
      { sku: "SKU-003", en: "Salmon Fillet", ar: "فيليه سلمون", qty: "8 kg" },
    ]
    return (
      <ItemGroup className="w-full max-w-">
        {items.map((item) => (
          <Item key={item.sku} variant="outline">
            <InventoryItem
              title={isRtl ? item.ar : item.en}
              description={`${item.sku} · ${item.qty}`}
            />
          </Item>
        ))}
      </ItemGroup>
    )
  },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex w-full max-w- flex-col gap-4">
      {(["default", "sm", "xs"] as const).map((size) => (
        <Item key={size} variant="outline" size={size}>
          <ItemContent>
            <ItemTitle>{size} size</ItemTitle>
          </ItemContent>
        </Item>
      ))}
    </div>
  ),
}

export const LongArabicContent: Story = {
  globals: { direction: "rtl" },
  parameters: { viewport: { defaultViewport: "mobile" } },
  render: () => (
    <Item variant="outline" className="w-full max-w-sm" dir="rtl">
      <ItemContent>
        <ItemTitle className="line-clamp-none break-words">
          طلب تحويل مكونات الإنتاج من المخزون الرئيسي إلى مخزون المطبخ
        </ItemTitle>
        <ItemDescription className="line-clamp-none break-words">
          راجع الكمية ووحدة القياس ورقم الدفعة قبل اعتماد التحويل.
        </ItemDescription>
      </ItemContent>
    </Item>
  ),
}
