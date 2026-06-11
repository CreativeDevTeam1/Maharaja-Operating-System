"use client";

import * as React from "react";
import { Save, ShieldCheck, UserPlus, Users } from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import { Badge, Button, Checkbox, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { DataTableScroll, FieldBlock, FormGrid, PageContainer, PageError, PageHeader, PageLoading, SectionCard, StatusBanner, StickyActionsCell, StickyActionsHead, TableActionButton, TableEmptyRow, TablePagination } from "@/components";
import { toneBadge, useFactoryTranslation, usePagination } from "@/lib";
import { useUsersAdmin } from "../application/use-admin-control";

export function UsersAdminPage() {
  const { t } = useFactoryTranslation();
  const { can } = useSession();
  const users = useUsersAdmin();
  const pagination = usePagination(users.rows ?? []);
  const [draft, setDraft] = React.useState({ username: "", email: "", fullName: "", password: "", roleId: "", permissions: [] as string[] });
  const [selectedPermissions, setSelectedPermissions] = React.useState<Record<string, string[]>>({});
  const [selectedRolePermissions, setSelectedRolePermissions] = React.useState<Record<string, string[]>>({});
  const [actionError, setActionError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setSelectedPermissions(Object.fromEntries(users.rows.map((row) => [row.id, row.permissions])));
  }, [users.rows]);

  React.useEffect(() => {
    setSelectedRolePermissions(Object.fromEntries(users.roles.map((role) => [role.id, role.permissions])));
    setDraft((current) => current.roleId ? current : { ...current, roleId: users.roles[0]?.id ?? "" });
  }, [users.roles]);

  if (users.status === "loading") {
    return <ProtectedRoute check={{ allOf: ["users.read"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (users.status === "error") {
    return <ProtectedRoute check={{ allOf: ["users.read"] }}><PageError title={t("admin.usersLoadFailed")} message={users.error ?? ""} /></ProtectedRoute>;
  }

  const canManageUsers = can({ allOf: ["users.manage"] });
  const canManageRoles = can({ allOf: ["roles.manage"] });
  const canCreate = canManageUsers && draft.username && draft.email && draft.fullName && draft.password && draft.roleId;

  async function run(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Action failed.");
    }
  }

  return (
    <ProtectedRoute check={{ allOf: ["users.read"] }}>
      <PageContainer>
        <PageHeader
          icon={Users}
          iconTone="primary"
          title={t("admin.usersTitle")}
          description={t("admin.usersDescription")}
          actions={canManageUsers ? <Button size="sm" disabled={!canCreate} onClick={() => void run(async () => { await users.create(draft); setDraft({ username: "", email: "", fullName: "", password: "", roleId: users.roles[0]?.id ?? "", permissions: [] }); })}><UserPlus className="size-3.5" />{t("admin.createUser")}</Button> : null}
        />

        {actionError ? <StatusBanner tone="danger" title={t("admin.userActionFailed")} description={actionError} /> : null}

        {canManageUsers ? (
          <SectionCard icon={UserPlus} title={t("admin.createUser")} description={t("admin.createUserDescription")}>
            <FormGrid columns={3}>
              <FieldBlock label={t("admin.username")} required><Input value={draft.username} onChange={(event) => setDraft((current) => ({ ...current, username: event.target.value }))} /></FieldBlock>
              <FieldBlock label={t("admin.email")} required><Input type="email" value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} /></FieldBlock>
              <FieldBlock label={t("admin.fullName")} required><Input value={draft.fullName} onChange={(event) => setDraft((current) => ({ ...current, fullName: event.target.value }))} /></FieldBlock>
              <FieldBlock label={t("admin.password")} required><Input type="password" value={draft.password} onChange={(event) => setDraft((current) => ({ ...current, password: event.target.value }))} /></FieldBlock>
              <FieldBlock label={t("admin.role")} required>
                <Select value={draft.roleId} disabled={!canManageRoles} onValueChange={(roleId) => setDraft((current) => ({ ...current, roleId }))}>
                  <SelectTrigger aria-label={t("admin.role")}><SelectValue /></SelectTrigger>
                  <SelectContent>{users.roles.map((role) => <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>)}</SelectContent>
                </Select>
              </FieldBlock>
            </FormGrid>
          </SectionCard>
        ) : null}

        <SectionCard icon={ShieldCheck} title={t("admin.userList")} description={t("admin.userListDescription")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("admin.user")}</TableHead>
                  <TableHead>{t("admin.role")}</TableHead>
                  <TableHead>{t("admin.status")}</TableHead>
                  <TableHead>{t("admin.permissions")}</TableHead>
                  <StickyActionsHead minWidth="10rem">{t("admin.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4"><div className="font-medium">{row.fullName}</div><div className="font-mono text-xs text-muted-foreground">{row.username} / {row.email}</div></TableCell>
                    <TableCell>
                      <Select value={row.roleId} disabled={!canManageRoles} onValueChange={(roleId) => void run(() => users.updateRole(row.id, roleId))}>
                        <SelectTrigger className="w-44" aria-label={t("admin.role")}><SelectValue /></SelectTrigger>
                        <SelectContent>{users.roles.map((role) => <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch checked={row.isActive} disabled={!canManageUsers} aria-label={t(row.isActive ? "admin.deactivateUser" : "admin.activateUser")} onCheckedChange={(isActive) => void run(() => users.updateStatus(row.id, isActive))} />
                        <Badge variant="outline" className={toneBadge[row.isActive ? "success" : "default"]}>{row.isActive ? t("admin.active") : t("admin.inactive")}</Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="grid min-w-80 grid-cols-2 gap-2">
                        {users.permissions.map((permission) => {
                          const checked = (selectedPermissions[row.id] ?? []).includes(permission.code);
                          return (
                            <label key={permission.code} className="flex items-center gap-2 text-xs">
                              <Checkbox
                                checked={checked}
                                disabled={!canManageUsers}
                                onCheckedChange={(next) => setSelectedPermissions((current) => {
                                  const existing = current[row.id] ?? [];
                                  return { ...current, [row.id]: next ? [...existing, permission.code] : existing.filter((code) => code !== permission.code) };
                                })}
                              />
                              <span>{permission.code}</span>
                            </label>
                          );
                        })}
                      </div>
                    </TableCell>
                    <StickyActionsCell>
                      {canManageUsers ? <TableActionButton label={t("admin.save")} variant="default" onClick={() => void run(() => users.updatePermissions(row.id, selectedPermissions[row.id] ?? []))}><Save className="size-3" /></TableActionButton> : null}
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {users.rows.length === 0 ? <TableEmptyRow colSpan={5} message={t("admin.noUsers")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} />
        </SectionCard>

        {canManageRoles ? (
          <SectionCard icon={ShieldCheck} title={t("admin.roles")} description={t("admin.permissions")} contentPadding="bare">
            <DataTableScroll>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="ps-4">{t("admin.role")}</TableHead>
                    <TableHead>{t("admin.permissions")}</TableHead>
                    <StickyActionsHead minWidth="10rem">{t("admin.actions")}</StickyActionsHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.roles.map((role) => (
                    <TableRow key={role.id}>
                      <TableCell className="ps-4 font-medium">{role.name}</TableCell>
                      <TableCell>
                        <div className="grid min-w-80 grid-cols-2 gap-2">
                          {users.permissions.map((permission) => {
                            const checked = (selectedRolePermissions[role.id] ?? []).includes(permission.code);
                            return (
                              <label key={permission.code} className="flex items-center gap-2 text-xs">
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(next) => setSelectedRolePermissions((current) => {
                                    const existing = current[role.id] ?? [];
                                    return { ...current, [role.id]: next ? [...existing, permission.code] : existing.filter((code) => code !== permission.code) };
                                  })}
                                />
                                <span>{permission.code}</span>
                              </label>
                            );
                          })}
                        </div>
                      </TableCell>
                      <StickyActionsCell>
                        <TableActionButton label={t("admin.save")} variant="default" onClick={() => void run(() => users.updateRolePermissions(role.id, selectedRolePermissions[role.id] ?? []))}><Save className="size-3" /></TableActionButton>
                      </StickyActionsCell>
                    </TableRow>
                  ))}
                  {users.roles.length === 0 ? <TableEmptyRow colSpan={3} message={t("admin.noUsers")} /> : null}
                </TableBody>
              </Table>
            </DataTableScroll>
          </SectionCard>
        ) : null}
      </PageContainer>
    </ProtectedRoute>
  );
}
