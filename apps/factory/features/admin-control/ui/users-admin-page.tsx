"use client";

import * as React from "react";
import { ShieldCheck, UserPlus, Users } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
import { Badge, Button, Checkbox, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { DataTableScroll, FieldBlock, FormGrid, PageContainer, PageError, PageHeader, PageLoading, SectionCard, StatusBanner, StickyActionsCell, StickyActionsHead, TableEmptyRow } from "@/components";
import { toneBadge, useFactoryTranslation } from "@/lib";
import { ROLE_OPTIONS, useUsersAdmin } from "../application/use-admin-control";

export function UsersAdminPage() {
  const { t } = useFactoryTranslation();
  const users = useUsersAdmin();
  const [draft, setDraft] = React.useState({ username: "", email: "", fullName: "", password: "", roleId: ROLE_OPTIONS[1].id, permissions: [] as string[] });
  const [selectedPermissions, setSelectedPermissions] = React.useState<Record<string, string[]>>({});
  const [actionError, setActionError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setSelectedPermissions(Object.fromEntries(users.rows.map((row) => [row.id, row.permissions])));
  }, [users.rows]);

  if (users.status === "loading") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageLoading variant="table" /></ProtectedRoute>;
  }
  if (users.status === "error") {
    return <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}><PageError title={t("admin.usersLoadFailed", "Users could not be loaded")} message={users.error ?? ""} /></ProtectedRoute>;
  }

  const canCreate = draft.username && draft.email && draft.fullName && draft.password && draft.roleId;

  async function run(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Action failed.");
    }
  }

  return (
    <ProtectedRoute check={{ allOf: ["factory.gm.read"] }}>
      <PageContainer>
        <PageHeader
          icon={Users}
          iconTone="primary"
          title={t("admin.usersTitle", "Users Management")}
          description={t("admin.usersDescription", "Create users, assign roles, toggle status, and manage permissions.")}
          actions={<Button size="sm" disabled={!canCreate} onClick={() => void run(async () => { await users.create(draft); setDraft({ username: "", email: "", fullName: "", password: "", roleId: ROLE_OPTIONS[1].id, permissions: [] }); })}><UserPlus className="size-3.5" />{t("admin.createUser", "Create user")}</Button>}
        />

        {actionError ? <StatusBanner tone="danger" title={t("admin.userActionFailed", "User action failed")} description={actionError} /> : null}

        <SectionCard icon={UserPlus} title={t("admin.createUser", "Create user")} description={t("admin.createUserDescription", "Create a backend user with a seeded role and optional permissions.")}>
          <FormGrid columns={3}>
            <FieldBlock label={t("admin.username", "Username")} required><Input value={draft.username} onChange={(event) => setDraft((current) => ({ ...current, username: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.email", "Email")} required><Input type="email" value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.fullName", "Full name")} required><Input value={draft.fullName} onChange={(event) => setDraft((current) => ({ ...current, fullName: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.password", "Password")} required><Input type="password" value={draft.password} onChange={(event) => setDraft((current) => ({ ...current, password: event.target.value }))} /></FieldBlock>
            <FieldBlock label={t("admin.role", "Role")} required>
              <Select value={draft.roleId} onValueChange={(roleId) => setDraft((current) => ({ ...current, roleId }))}>
                <SelectTrigger aria-label={t("admin.role", "Role")}><SelectValue /></SelectTrigger>
                <SelectContent>{ROLE_OPTIONS.map((role) => <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>)}</SelectContent>
              </Select>
            </FieldBlock>
          </FormGrid>
        </SectionCard>

        <SectionCard icon={ShieldCheck} title={t("admin.userList", "User List")} description={t("admin.userListDescription", "Change roles, status, and permission codes from the backend permission catalogue.")} contentPadding="bare">
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("admin.user", "User")}</TableHead>
                  <TableHead>{t("admin.role", "Role")}</TableHead>
                  <TableHead>{t("admin.status", "Status")}</TableHead>
                  <TableHead>{t("admin.permissions", "Permissions")}</TableHead>
                  <StickyActionsHead minWidth="10rem">{t("admin.actions", "Actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4"><div className="font-medium">{row.fullName}</div><div className="font-mono text-xs text-muted-foreground">{row.username} / {row.email}</div></TableCell>
                    <TableCell>
                      <Select value={row.roleId} onValueChange={(roleId) => void run(() => users.updateRole(row.id, roleId))}>
                        <SelectTrigger className="w-44" aria-label={t("admin.role", "Role")}><SelectValue /></SelectTrigger>
                        <SelectContent>{ROLE_OPTIONS.map((role) => <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch checked={row.isActive} onCheckedChange={(isActive) => void run(() => users.updateStatus(row.id, isActive))} />
                        <Badge variant="outline" className={toneBadge[row.isActive ? "success" : "default"]}>{row.isActive ? t("admin.active", "Active") : t("admin.inactive", "Inactive")}</Badge>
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
                      <Button size="xs" onClick={() => void run(() => users.updatePermissions(row.id, selectedPermissions[row.id] ?? []))}>{t("admin.save", "Save")}</Button>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {users.rows.length === 0 ? <TableEmptyRow colSpan={5} message={t("admin.noUsers", "No users found.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
