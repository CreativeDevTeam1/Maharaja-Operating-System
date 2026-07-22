# Data Table Card Layout Standard

Status: **Required Design System standard**
Scope: every application in the Maharaja monorepo

## Contract

Every data table rendered in a card uses the `@maharaja/ui` `Table` primitive and keeps its default `layout="fixed"`. The primitive reserves a `32rem` scroll viewport (`--table-card-viewport-height`) regardless of row count or state. Headers remain sticky while rows scroll inside that viewport.

This geometry is invariant during pagination, filtering, search, sorting, refresh, selection, empty results, loading, and recoverable errors. Empty space is intentional. Never size a table card from its current rows and never add placeholder rows to simulate height.

`layout="content"` is the only opt-out. It is for genuinely inline, non-card tabular content such as a small comparison embedded in prose. Product data tables, queues, grids, and table-shaped lists must not use it.

## Required composition

```tsx
<Card>
  <CardHeader>{/* stable title and controls */}</CardHeader>
  <CardContent className="p-0">
    <Table id="orders-table" scrollLabel="Orders data table">
      <TableHeader>{/* semantic th cells */}</TableHeader>
      <TableBody>
        {state === "ready" ? rows.map(renderRow) : null}
        {state === "empty" ? (
          <TableStateRow colSpan={6}>No orders match the filters.</TableStateRow>
        ) : null}
        {state === "loading" ? (
          <TableStateRow colSpan={6} state="loading">Loading orders...</TableStateRow>
        ) : null}
        {state === "error" ? (
          <TableStateRow colSpan={6} state="error">Orders could not be loaded.</TableStateRow>
        ) : null}
      </TableBody>
    </Table>
    <DataTablePagination
      controls="orders-table"
      page={pagination.page}
      totalPages={pagination.totalPages}
      totalItems={pagination.totalItems}
      pageSize={pagination.pageSize}
      onPageChange={pagination.setPage}
      onPageSizeChange={pagination.setPageSize}
    />
  </CardContent>
</Card>
```

## State rules

- Keep the table, header, and pagination mounted while data changes. Swap rows for `TableStateRow`; do not replace the card with an alert or a differently sized block for recoverable table errors.
- Use `TableSkeleton` for a table-only initial scaffold. It uses the same fixed viewport by default.
- Always render `DataTablePagination`, including for zero or one page. It disables unavailable actions and preserves its footer space.
- Reset to page 1 when filters, search, or page size change. Clamp the active page when the result count shrinks.
- Page-size options default to 10, 25, and 50. Larger pages scroll within the fixed viewport.
- Do not animate height, row insertion, or the pagination position.

## Accessibility and internationalization

- Supply `scrollLabel` with a concise, localized name. The viewport is keyboard focusable and scrollable.
- Preserve native `table`, `thead`, `tbody`, `th`, and `td` semantics. Sorting controls expose an accessible label and state; selection controls label the row they select.
- `TableStateRow` exposes loading and error announcements without changing geometry. `DataTablePagination` announces result and page changes and uses native buttons/select controls.
- Focus stays on the pagination or page-size control that initiated a change. Data refresh must not force focus back to the document.
- Logical alignment and globally mirrored directional icons make LTR and RTL geometry identical.
- Pagination uses 44px targets on coarse pointers through the shared `Button` contract. The global reduced-motion rule suppresses decorative movement.

## Responsive behavior

The `32rem` table viewport is shared at every breakpoint. Horizontal and vertical overflow stay inside the keyboard-scrollable viewport; page-level horizontal overflow is a defect. The pagination footer uses a consistent two-row mobile layout and one-row layout from `sm` upward, with no page-dependent slot count.

## Verification checklist

- Compare the table container, card, header, and pagination bounding boxes before and after every supported interaction.
- Verify first, middle, and last pages; 10/25/50 page sizes; no matches; loading; and error.
- Check 360, 768, 1024, and 1440px widths in LTR and RTL.
- Test keyboard focus, sorting, selection, page controls, page-size control, screen-reader names/status, coarse-pointer targets, reduced motion, and WCAG AA axe rules.
- Use the `UI/Table > FixedCard` Storybook story as the canonical visual and interaction fixture.
