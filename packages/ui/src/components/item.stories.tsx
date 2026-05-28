import type { Meta, StoryObj } from "@storybook/react"
import { Item, ItemMedia, ItemContent, ItemTitle, ItemDescription, ItemActions, ItemGroup } from "./item"
import { Button } from "./button"
import { PackageIcon } from "lucide-react"

const meta: Meta<typeof Item> = {
  title: "UI/Item",
  component: Item,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Item>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Item className="w-80">
        <ItemMedia variant="icon">
          <PackageIcon />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{t("Chicken Breast", "صدر دجاج")}</ItemTitle>
          <ItemDescription>{t("SKU-001 · 25 kg in stock", "رمز-001 · 25 كجم في المخزون")}</ItemDescription>
        </ItemContent>
      </Item>
    )
  },
}

export const WithActions: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Item variant="outline" className="w-80">
        <ItemMedia variant="icon">
          <PackageIcon />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{t("Beef Tenderloin", "لحم بقري")}</ItemTitle>
          <ItemDescription>{t("SKU-002 · 12 kg remaining", "رمز-002 · 12 كجم متبقي")}</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="ghost" size="sm">{t("View", "عرض")}</Button>
        </ItemActions>
      </Item>
    )
  },
}

export const Group: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    const items = [
      { sku: "SKU-001", name: t("Chicken Breast", "صدر دجاج"), qty: t("25 kg", "25 كجم") },
      { sku: "SKU-002", name: t("Beef Tenderloin", "لحم بقري"), qty: t("12 kg", "12 كجم") },
      { sku: "SKU-003", name: t("Salmon Fillet", "فيليه سلمون"), qty: t("8 kg", "8 كجم") },
    ]
    return (
      <ItemGroup className="w-80">
        {items.map((item) => (
          <Item key={item.sku} variant="outline">
            <ItemMedia variant="icon">
              <PackageIcon />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{item.name}</ItemTitle>
              <ItemDescription>{item.sku} · {item.qty}</ItemDescription>
            </ItemContent>
          </Item>
        ))}
      </ItemGroup>
    )
  },
}

export const Sizes: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <div className="flex flex-col gap-4 w-80">
        <Item variant="outline" size="default">
          <ItemContent>
            <ItemTitle>{t("Default size", "الحجم الافتراضي")}</ItemTitle>
          </ItemContent>
        </Item>
        <Item variant="outline" size="sm">
          <ItemContent>
            <ItemTitle>{t("Small size", "حجم صغير")}</ItemTitle>
          </ItemContent>
        </Item>
        <Item variant="outline" size="xs">
          <ItemContent>
            <ItemTitle>{t("Extra small", "صغير جداً")}</ItemTitle>
          </ItemContent>
        </Item>
      </div>
    )
  },
}
