"use client"

import * as React from "react"

import { Checkbox } from "#components/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#components/table"
import { cn } from "#lib/utils"

export type PermissionMatrixRole = {
  id: string
  name: string
}

export type PermissionMatrixPermission = {
  code: string
  name: string
  description?: string
  group: string
}

export type PermissionMatrixProps = {
  roles: PermissionMatrixRole[]
  permissions: PermissionMatrixPermission[]
  value: Record<string, string[]>
  onPermissionChange(roleId: string, permissionCode: string, checked: boolean): void
  getCheckboxLabel(role: PermissionMatrixRole, permission: PermissionMatrixPermission): string
  permissionColumnLabel: string
  emptyLabel: string
  scrollLabel?: string
  disabled?: boolean
  showCodes?: boolean
  className?: string
}

export type PermissionChecklistProps = {
  permissions: PermissionMatrixPermission[]
  value: string[]
  onPermissionChange(permissionCode: string, checked: boolean): void
  emptyLabel: string
  getCheckboxLabel?(permission: PermissionMatrixPermission): string
  disabled?: boolean
  showCodes?: boolean
  className?: string
}

function groupPermissions(permissions: PermissionMatrixPermission[]) {
  const grouped = new Map<string, PermissionMatrixPermission[]>()
  for (const permission of permissions) {
    const rows = grouped.get(permission.group) ?? []
    rows.push(permission)
    grouped.set(permission.group, rows)
  }
  return [...grouped.entries()]
}

/**
 * Cross-application role-permission editor.
 *
 * Permissions are grouped into readable sections and roles remain in stable
 * columns, mirroring the way administrators compare access across teams. The
 * table owns responsive horizontal scrolling, sticky headers, keyboard focus,
 * and explicit checkbox labels.
 */
export function PermissionMatrix({
  roles,
  permissions,
  value,
  onPermissionChange,
  getCheckboxLabel,
  permissionColumnLabel,
  emptyLabel,
  scrollLabel,
  disabled,
  showCodes = true,
  className,
}: PermissionMatrixProps) {
  const groups = React.useMemo(() => groupPermissions(permissions), [permissions])

  return (
    <Table
      layout="content"
      scrollLabel={scrollLabel}
      className={cn("min-w-[48rem]", className)}
    >
      <TableHeader>
        <TableRow className="hover:bg-card">
          <TableHead
            scope="col"
            sticky="start"
            className="min-w-72 ps-4"
          >
            {permissionColumnLabel}
          </TableHead>
          {roles.map((role) => (
            <TableHead key={role.id} scope="col" className="min-w-40 text-center">
              {role.name}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map(([group, groupPermissions]) => (
          <React.Fragment key={group}>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableCell colSpan={roles.length + 1} className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <span className="sticky start-4 block w-fit">{group}</span>
              </TableCell>
            </TableRow>
            {groupPermissions.map((permission) => (
              <TableRow key={permission.code}>
                <TableCell sticky="start" className="max-w-96 whitespace-normal ps-4">
                  <div className="font-medium text-foreground">{permission.name}</div>
                  {permission.description ? (
                    <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{permission.description}</div>
                  ) : null}
                  {showCodes ? <code dir="ltr" className="mt-1 block text-start text-[11px] text-muted-foreground">{permission.code}</code> : null}
                </TableCell>
                {roles.map((role) => (
                  <TableCell key={role.id} className="text-center">
                    <Checkbox
                      checked={(value[role.id] ?? []).includes(permission.code)}
                      disabled={disabled}
                      aria-label={getCheckboxLabel(role, permission)}
                      onCheckedChange={(next) => onPermissionChange(role.id, permission.code, next === true)}
                      className="mx-auto"
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </React.Fragment>
        ))}
        {permissions.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={Math.max(1, roles.length + 1)} className="h-32 text-center text-sm text-muted-foreground">
              {emptyLabel}
            </TableCell>
          </TableRow>
        ) : null}
      </TableBody>
    </Table>
  )
}

/** Grouped checklist for direct permission editors and compact access surfaces. */
export function PermissionChecklist({
  permissions,
  value,
  onPermissionChange,
  emptyLabel,
  getCheckboxLabel,
  disabled,
  showCodes = true,
  className,
}: PermissionChecklistProps) {
  const groups = React.useMemo(() => groupPermissions(permissions), [permissions])

  if (permissions.length === 0) {
    return <p className={cn("py-6 text-center text-sm text-muted-foreground", className)}>{emptyLabel}</p>
  }

  return (
    <div data-slot="permission-checklist" className={cn("space-y-5", className)}>
      {groups.map(([group, groupRows]) => (
        <fieldset key={group} className="space-y-2.5">
          <legend className="mb-2 text-start text-xs font-semibold text-muted-foreground">{group}</legend>
          <div className="grid items-stretch gap-2 sm:grid-cols-2">
            {groupRows.map((permission) => (
              <label
                key={permission.code}
                data-slot="permission-checklist-item"
                className="flex min-w-0 items-start gap-2.5 rounded-md border border-border/70 p-3 text-start transition-colors hover:bg-muted/40"
              >
                <Checkbox
                  checked={value.includes(permission.code)}
                  disabled={disabled}
                  aria-label={getCheckboxLabel?.(permission)}
                  onCheckedChange={(next) => onPermissionChange(permission.code, next === true)}
                  className="mt-0.5 shrink-0"
                />
                <span data-slot="permission-checklist-label" className="min-w-0 flex-1">
                  <span className="block text-xs font-medium leading-5">{permission.name}</span>
                  {permission.description ? <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{permission.description}</span> : null}
                  {showCodes ? <code dir="ltr" className="mt-1 block truncate text-start text-[11px] text-muted-foreground">{permission.code}</code> : null}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  )
}
