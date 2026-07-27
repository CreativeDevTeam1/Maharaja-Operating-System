# Record View Details Dialog Standard

Status: **Required Design System standard**

Use the shared Dialog pattern for read-only record inspection. It opens centered,
traps keyboard focus, and blocks the background until dismissed, so the user
returns to exactly the page and table state they left. Do not navigate, expand a
row, or mount a second card for this interaction.

## Required composition

```tsx
<ViewDetailsDialog
  trigger={viewAction}
  open={open}
  onOpenChange={setOpen}
  title="Record details"
  description={record.id}
  closeLabel="Close details"
  dir={isRtl ? "rtl" : "ltr"}
>
  <DetailsDialogGrid>
    <DetailsDialogItem label="Status" value={record.status} />
    <DetailsDialogItem label="Created at" value={record.createdAt} />
  </DetailsDialogGrid>
  <DetailsDialogSection title="Payload">
    {/* Feature-specific values only; the shell remains shared. */}
  </DetailsDialogSection>
</ViewDetailsDialog>
```

## Interaction contract

- Use `ViewDetailsDialog`; do not rebuild the root, trigger, shell, or close action in a feature.
- The low-level detail shell is intentionally private. Applications only import
  `ViewDetailsDialog` and the shared content-layout primitives.
- The Dialog opens centered on screen; there is no anchoring or placement to choose.
- Use the shared responsive width, bounded height, and modal focus behavior. These
  geometry and modality options are intentionally not customizable on
  `ViewDetailsDialog`.
- Open immediately and render loading or error feedback inside the Dialog when
  details are fetched asynchronously.
- Close on outside press, Escape, or the standard close button.
- Restore focus to the trigger after closing.
- Dismissal, focus, dialog semantics, modality, and placement handlers are not
  consumer options; feature code cannot cancel or replace those behaviors.
- The composition is always modal: focus is trapped and the background is inert
  while it is open.
- Close the Dialog before pagination, filtering, sorting, or removing its row.
- Keep large payloads inside the content's bounded scroll area so opening the
  Dialog never changes document or table dimensions.

## Content contract

- Use `DetailsDialogGrid` and `DetailsDialogItem` for semantic name/value
  metadata; they render as a description list.
- Use `DetailsDialogSection` for payloads or related groups.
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
- Do render loading, empty, and recoverable error feedback with `DetailsDialogState` inside the Dialog body.
- Do not use raw color utilities, black payload cards, nested page cards, or
  editable form controls for read-only values.
- Do not use a Popover for any of this. Popovers are reserved for lightweight
  contextual hints and simple action menus.
- For multi-step or multi-field editing, use `WorkflowDialogContent` instead.

## Responsive, direction, and motion behavior

`ViewDetailsDialog` owns the shared responsive Dialog width, centered placement,
bounded height with an internally scrolling body, logical spacing, Design System
elevation, background overlay, and motion-duration tokens. Consumers pass the
active `dir`; centering is direction-correct in both LTR and RTL. The shared
motion utilities automatically honor reduced-motion preferences.

## Validation

Every adoption must cover the correct record, loading and error content,
outside-press/Escape/close dismissal, focus trapping, focus restoration, no
document-height change, and both LTR and RTL rendering. The
`UI/ViewDetailsDialog` stories are the canonical visual and interaction
examples, and `apps/factory/e2e/popover-not-a-modal.spec.ts` enforces that no
Popover regresses into a modal.

## Governed exceptions

The word **View** is reserved for this read-only Dialog interaction. Actions
that intentionally leave the current context must describe the actual workflow:

- `Open` for a dedicated resolution workspace, such as alert triage.
- `Manage` for extensive editing, such as recipe versions.
- `Record` or `Confirm` for transactional dispatch and receipt workflows.
- `Download` for files.
- `View all` may navigate only when it clearly means opening an entire
  collection, not inspecting one record.

Do not add a page, Drawer, Popover, row expansion, or inline detail card behind a
record View icon. A dedicated page or Drawer is justified only for complex editing or
multi-step workflows, and its action must use one of the explicit labels above.

## Documented workflow exceptions

There are currently no exceptions behind a record-level **View** label or icon.
The Factory App does contain dedicated workflow surfaces whose action names
state their purpose and therefore do not masquerade as View interactions:

- **Open alert workspace** opens alert triage because resolution changes status
  and may require escalation.
- **Manage recipe versions** opens version management because it creates and
  edits governed recipe versions.
- **Resume batch** opens the batch workflow because staging, consumption, and
  finalization are multi-step mutations.

Any future exception must be added to this section with its user-visible action
label and business justification. It must not use **View**.
