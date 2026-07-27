# Card Header Layout Standard

`CardHeaderLayout` is the Design System contract for every card that exposes
search, filters, reporting periods, tabs, button groups, or contextual actions.

## Required composition

- Pass the localized card `title` and optional `description` to
  `CardHeaderLayout`.
- Pass interactive content through `controls`. The layout places the heading
  at logical inline-start and controls at logical inline-end.
- Pass a localized `controlsLabel` when several controls form one related
  group. Every individual input, select, and icon-only control still needs its
  own accessible name.
- Use `CardHeaderFilters` for filter clusters. Set `columns` to `2`, `3`, `4`,
  or `6`; do not create page-specific responsive filter grids.
- Use `leading` for an optional icon or status visual. Decorative icons must
  use `aria-hidden="true"`. The shared layout top-aligns this visual with the
  first title line; consumers must not override its vertical alignment.
- Factory feature code must not compose `CardHeader` directly. `SectionCard`
  delegates its title, description, and `headerActions` to this layout.

```tsx
<Card>
  <CardHeaderLayout
    title={t("inventory.currentStock")}
    description={t("inventory.currentStockDescription")}
    controlsLabel={t("inventory.stockFilters")}
    controls={
      <CardHeaderFilters columns={2} aria-label={t("inventory.stockFilters")}>
        <SearchInput ariaLabel={t("inventory.searchStock")} />
        <Select>
          <SelectTrigger aria-label={t("inventory.location")} />
          <SelectContent>{/* localized options */}</SelectContent>
        </Select>
      </CardHeaderFilters>
    }
  />
  <CardContent>{/* card body */}</CardContent>
</Card>
```

## Responsive and bidirectional behavior

- Mobile cards stack the control group below the title.
- Tablet and desktop cards keep the heading and controls in one non-wrapping
  outer flex row with vertical-center alignment.
- Tablet control groups may wrap internally when their combined intrinsic
  width requires it. The title never drops beneath or above the controls.
- Desktop control groups remain on one line. Shared filter grids use their
  declared responsive column count without changing the outer header row.
- The naturally sized heading is capped so it cannot grow indefinitely. A
  shared compact gap prevents collisions, while logical auto margin anchors
  controls to the opposite card-content edge.
- Logical layout automatically places controls on the right in LTR and on the
  left in RTL without changing DOM or keyboard order.

`CardHeaderControls` owns the shared spacing, wrapping, logical auto-margin
anchor, alignment, and group semantics. Consumers may set intrinsic control
widths but must not recreate the flex/grid breakpoint behavior or override the
shared controls container.

## Sticky table background

`TableRow` owns the row background for default, hover, expanded, selected, and
semantic row states through `--table-row-surface`. Every surface is resolved
against the opaque `--card` token before it reaches a sticky `TableCell` or
`TableActionCell`, preserving the row color without exposing horizontally
scrolling content beneath the pinned layer. Do not add page-level action-cell
background, opacity, or hover overrides.
