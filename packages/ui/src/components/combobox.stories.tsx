import type { Meta, StoryObj } from "@storybook/react"
import { within, userEvent, expect, screen } from "@storybook/test"
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxSeparator,
} from "./combobox"

const meta: Meta<typeof Combobox> = {
  title: "UI/Combobox",
  component: Combobox,
  tags: ["autodocs"],
}

export default meta
type Story = StoryObj<typeof Combobox>

export const Default: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    const items = [
      { value: "chicken", label: t("Chicken Breast", "صدر دجاج") },
      { value: "beef", label: t("Beef Tenderloin", "لحم بقري") },
      { value: "lamb", label: t("Lamb Chops", "ضلوع لحم ضأن") },
      { value: "salmon", label: t("Salmon Fillet", "فيليه سلمون") },
    ]
    return (
      <Combobox>
        <ComboboxInput placeholder={t("Search ingredients…", "بحث عن مكونات…")} aria-label={t("Search ingredients", "بحث عن المكونات")} showClear />
        <ComboboxContent>
          <ComboboxList>
            <ComboboxEmpty>{t("No ingredients found.", "لا توجد مكونات.")}</ComboboxEmpty>
            {items.map((item) => (
              <ComboboxItem key={item.value} value={item.value}>
                {item.label}
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Two elements have role="combobox" (the input and the trigger button).
    // The input is the first one rendered.
    const input = canvas.getAllByRole("combobox")[0]
    await userEvent.click(input)
    const list = await screen.findByRole("listbox")
    await expect(list).toBeInTheDocument()
  },
}

export const WithGroups: Story = {
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl"
    const t = (en: string, ar: string) => isRtl ? ar : en
    return (
      <Combobox>
        <ComboboxInput placeholder={t("Search SKU…", "بحث عن رمز…")} aria-label={t("Search SKU", "بحث عن الرمز")} showClear />
        <ComboboxContent>
          <ComboboxList>
            <ComboboxEmpty>{t("No results.", "لا نتائج.")}</ComboboxEmpty>
            <ComboboxGroup>
              <ComboboxLabel>{t("Meat", "لحوم")}</ComboboxLabel>
              <ComboboxItem value="chicken">{t("Chicken Breast", "صدر دجاج")}</ComboboxItem>
              <ComboboxItem value="beef">{t("Beef Tenderloin", "لحم بقري")}</ComboboxItem>
            </ComboboxGroup>
            <ComboboxSeparator />
            <ComboboxGroup>
              <ComboboxLabel>{t("Seafood", "مأكولات بحرية")}</ComboboxLabel>
              <ComboboxItem value="salmon">{t("Salmon Fillet", "فيليه سلمون")}</ComboboxItem>
              <ComboboxItem value="shrimp">{t("Shrimp", "روبيان")}</ComboboxItem>
            </ComboboxGroup>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    )
  },
}
