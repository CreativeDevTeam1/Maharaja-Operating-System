# Table Action Column Standard

`TableActionHead`, `TableActionCell`, and `TableActionButton` are the Design
System contract for row-level table commands.

## Required composition

- Declare one table-level ordered action set and one fixed `actionCount`.
- Render the same ordered action set for every row.
- Keep an unavailable action in its slot with `disabled`; never return `null`
  or replace it with a dash.
- Use `TableActionButton` for every command. The localized `label` is the
  accessible name and default tooltip. Use `tooltip` only when a shorter
  localized tooltip is useful.
- Use semantic icons. Do not place visible text in an action button.
- Use `loading` for an action mutation when row/action-specific pending state
  is available.
- Use the `actions` definition array for simple command sets. The `render`
  callback composes a generated action button with a shared popover, dialog,
  or menu trigger.
- A record-level **View** definition must use `render` to compose its generated
  button with `ViewDetailsDialog`; an unwrapped View icon is forbidden.

```tsx
<TableActionHead actionCount={3}>{t("actions")}</TableActionHead>

<TableActionCell
  actionCount={3}
  label={t("actionsFor", { name: row.name })}
  actions={[
    {
      id: "view",
      label: t("view"),
      icon: <EyeIcon />,
      render: (button) => (
        <ViewDetailsDialog
          trigger={button}
          title={t("recordDetails")}
          description={row.id}
          closeLabel={t("closeDetails")}
          dir={dir}
        >
          <DetailsDialogGrid>
            <DetailsDialogItem label={t("status")} value={row.status} />
          </DetailsDialogGrid>
        </ViewDetailsDialog>
      ),
    },
    {
      id: "approve",
      label: t("approve"),
      icon: <CheckIcon />,
      disabled: !row.canApprove,
      onClick: () => approve(row),
    },
    {
      id: "delete",
      label: t("delete"),
      icon: <Trash2Icon />,
      variant: "destructive",
      disabled: !row.canDelete,
      onClick: () => remove(row),
    },
  ]}
/>
```

`TableActionButton` uses the shared `IconButton`, the table touch-target size,
shared spacing and motion, localized Radix tooltip behavior, and a soft
`aria-disabled` state. Soft-disabled actions stay focusable so keyboard users
can discover their tooltip, while the shared `Button` interaction guard
prevents pointer and keyboard activation.

## Direction and layout

The column is pinned to logical inline-end. In LTR it appears on the right; in
RTL it appears on the left. Button order remains stable inside an LTR-isolated
action group. Column width is derived only from `actionCount`, button size,
shared gap, and shared cell padding.

## Deliberate non-actions

An inline field editor may remain in its data column when it directly edits
the represented value, such as a role `Select` in the Role column or an active
status `Switch` in the Status column. It is not an action-column command.
Navigation, dialogs, popovers, mutations, lifecycle operations, retries,
downloads, and record views are row actions and must use this standard.
