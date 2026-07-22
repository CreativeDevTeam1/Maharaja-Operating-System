import * as React from "react"
import type { Meta, StoryObj } from "@storybook/react"
import { expect, userEvent, within } from "@storybook/test"

import { PermissionChecklist, PermissionMatrix } from "./permission-matrix"

function localizedRoles(isRtl: boolean) {
  return [
    { id: "gm", name: isRtl ? "المدير العام" : "General Manager" },
    { id: "inventory", name: isRtl ? "مدير المخزون" : "Inventory Manager" },
    { id: "kitchen", name: isRtl ? "مدير المطبخ" : "Kitchen Manager" },
  ]
}

function localizedPermissions(isRtl: boolean) {
  return [
    { code: "inventory.read", name: isRtl ? "عرض المخزون" : "View inventory", description: isRtl ? "عرض المخزون في المواقع المصرح بها." : "See stock across assigned locations.", group: isRtl ? "المخزون" : "Inventory" },
    { code: "inventory.post", name: isRtl ? "ترحيل حركات المخزون" : "Post inventory movements", description: isRtl ? "تسجيل عمليات الاستلام والصرف المعتمدة." : "Record approved receipts and dispatches.", group: isRtl ? "المخزون" : "Inventory" },
    { code: "roles.manage", name: isRtl ? "إدارة صلاحيات الأدوار" : "Manage role permissions", description: isRtl ? "تغيير الوصول الذي يرثه كل مستخدمي الدور." : "Change access inherited by every role member.", group: isRtl ? "الإدارة" : "Administration" },
    { code: "users.manage", name: isRtl ? "إدارة وصول المستخدمين" : "Manage user access", description: isRtl ? "إنشاء الحسابات وتحديث الوصول المباشر." : "Create accounts and update direct access.", group: isRtl ? "الإدارة" : "Administration" },
  ]
}

const meta: Meta<typeof PermissionMatrix> = {
  title: "UI/PermissionMatrix",
  component: PermissionMatrix,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
}

export default meta
type Story = StoryObj<typeof PermissionMatrix>

function InteractivePermissionMatrix({ isRtl }: { isRtl: boolean }) {
  const roles = localizedRoles(isRtl)
  const permissions = localizedPermissions(isRtl)
  const [value, setValue] = React.useState<Record<string, string[]>>({
    gm: permissions.map((permission) => permission.code),
    inventory: ["inventory.read", "inventory.post"],
    kitchen: ["inventory.read"],
  })

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="overflow-hidden rounded-lg border bg-card">
      <PermissionMatrix
        roles={roles}
        permissions={permissions}
        value={value}
        permissionColumnLabel={isRtl ? "الصلاحية" : "Permission"}
        emptyLabel={isRtl ? "لا توجد صلاحيات" : "No permissions available"}
        scrollLabel={isRtl ? "مصفوفة صلاحيات الأدوار" : "Role permission matrix"}
        getCheckboxLabel={(role, permission) => `${role.name}: ${permission.name}`}
        showCodes={!isRtl}
        onPermissionChange={(roleId, permissionCode, checked) => setValue((current) => {
          const existing = current[roleId] ?? []
          return {
            ...current,
            [roleId]: checked
              ? [...new Set([...existing, permissionCode])]
              : existing.filter((code) => code !== permissionCode),
          }
        })}
      />
    </div>
  )
}

function InteractivePermissionChecklist({ isRtl }: { isRtl: boolean }) {
  const permissions = localizedPermissions(isRtl)
  const [value, setValue] = React.useState(["inventory.read"])

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="mx-auto max-w-2xl rounded-lg border bg-popover p-4">
      <PermissionChecklist
        permissions={permissions}
        value={value}
        emptyLabel={isRtl ? "لا توجد صلاحيات" : "No permissions available"}
        showCodes={!isRtl}
        getCheckboxLabel={(permission) => permission.name}
        onPermissionChange={(permissionCode, checked) => setValue((current) => checked
          ? [...new Set([...current, permissionCode])]
          : current.filter((code) => code !== permissionCode))}
      />
    </div>
  )
}

export const Interactive: Story = {
  render: (_, context) => <InteractivePermissionMatrix isRtl={context.globals.direction === "rtl"} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const checkbox = canvas.getByRole("checkbox", { name: "Inventory Manager: Manage role permissions" })
    await expect(checkbox).not.toBeChecked()
    await userEvent.click(checkbox)
    await expect(checkbox).toBeChecked()
  },
}

export const GroupedChecklist: Story = {
  render: (_, context) => <InteractivePermissionChecklist isRtl={context.globals.direction === "rtl"} />,
}
