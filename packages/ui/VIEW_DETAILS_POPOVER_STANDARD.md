# Contextual View Details Popover Standard

Status: **Required Design System standard**

Use the shared Popover pattern for lightweight, read-only record inspection that
should preserve the user's page and table context. Do not navigate, expand a
row, or mount a second card for this interaction.

## Required composition

```tsx
<ViewDetailsPopover
  trigger={viewAction}
  open={open}
  onOpenChange={setOpen}
  title="Record details"
  description={record.id}
  closeLabel="Close details"
  side={isRtl ? "left" : "right"}
  align="start"
  dir={isRtl ? "rtl" : "ltr"}
>
  <DetailsPopoverGrid>
    <DetailsPopoverItem label="Status" value={record.status} />
    <DetailsPopoverItem label="Created at" value={record.createdAt} />
  </DetailsPopoverGrid>
  <DetailsPopoverSection title="Payload">
    {/* Feature-specific values only; the shell remains shared. */}
  </DetailsPopoverSection>
</ViewDetailsPopover>
```

## Interaction contract

- Use `ViewDetailsPopover`; do not rebuild the root, trigger, shell, or close action in a feature.
- Anchor the Popover to the action that opened it.
- Open immediately and render loading or error feedback inside the Popover when
  details are fetched asynchronously.
- Close on outside interaction, Escape, or the standard close button.
- Restore focus to the trigger after closing.
- The standard composition is modal so keyboard focus remains contextual while open.
- Close the Popover before pagination, filtering, sorting, or removing its row.
- Keep large payloads inside the content's bounded scroll area so opening the
  Popover never changes document or table dimensions.

## Content contract

- Use `DetailsPopoverGrid` and `DetailsPopoverItem` for semantic name/value
  metadata; they render as a description list.
- Use `DetailsPopoverSection` for payloads or related groups.
- Keep identifiers and machine payloads in a monospace style and use an explicit
  LTR direction for machine-formatted JSON inside RTL interfaces.
- Use semantic badges for statuses and Design System tone tokens for errors.
- Use `DetailCard` and `DetailCardItem`; they are the same surface and metadata
  row primitives used by the Notification Drawer. Do not recreate their border,
  radius, elevation, icon tile, or label typography in a feature.
- Keep the trigger at least 44 by 44 CSS pixels in table action columns.

## Usage guidance

- Do use short section headings, optional supporting descriptions, and semantic
  icons to make dense operational records scannable.
- Do render loading, empty, and recoverable error feedback with `DetailsPopoverState` inside the anchored surface.
- Do not use raw color utilities, black payload cards, nested page cards, or
  editable form controls for read-only values.
- Do not use a Popover for a long editing workflow; use the shared Sheet pattern.

## Responsive, direction, and motion behavior

`ViewDetailsPopover` owns the shared responsive Popover width, viewport
collision handling, bounded height, logical spacing, Design System elevation,
and motion-duration tokens. Consumers must pass the active `dir` and choose the
logical alignment that keeps the surface inside the viewport. The shared motion
utilities automatically honor reduced-motion preferences.

## Validation

Every adoption must cover the correct record, loading and error content,
outside/Escape/close dismissal, focus restoration, no document-height change,
and both LTR and RTL rendering. The `UI/DetailsPopover` stories are the
canonical visual and interaction examples.

## Governed exceptions

The word **View** is reserved for this read-only Popover interaction. Actions
that intentionally leave the current context must describe the actual workflow:

- `Open` for a dedicated resolution workspace, such as alert triage.
- `Manage` for extensive editing, such as recipe versions.
- `Record` or `Confirm` for transactional dispatch and receipt workflows.
- `Download` for files.
- `View all` may navigate only when it clearly means opening an entire
  collection, not inspecting one record.

Do not add a page, Drawer, row expansion, or inline detail card behind a record
View icon. A dedicated page or Drawer is justified only for complex editing or
multi-step workflows, and its action must use one of the explicit labels above.
