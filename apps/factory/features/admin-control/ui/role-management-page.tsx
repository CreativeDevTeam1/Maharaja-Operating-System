"use client";

import * as React from "react";
import { KeyRound, Pencil, RotateCcw, Save, ShieldCheck, SlidersHorizontal, UserCheck, UserPlus, Users, UserX, X } from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  DestructiveActionDialog,
  Input,
  notify,
  PendingChangesToast,
  PermissionChecklist,
  PermissionMatrix,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  tableActionColumnWidth,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import type { LifecycleAction, PermissionMatrixPermission } from "@maharaja/ui";
import type { UserResponse } from "@maharaja/api/factory";
import {
  DataTableScroll,
  FieldBlock,
  FieldError,
  FormGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,

  SectionCard,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  StatusBanner,
  TableEmptyRow,
  TablePagination,
} from "@/components";
import { localizePermission, useFactoryTranslation, usePagination } from "@/lib";
import { useRoleManagement } from "../application/use-admin-control";

const EMPTY_USER_DRAFT = {
  username: "",
  fullName: "",
  password: "",
  roleId: "",
  permissions: [] as string[],
};

// The directory reserves one inline-end column for its four lifecycle actions and
// splits the rest evenly, so User, Role, and Permission Overrides stay the same
// width at every viewport instead of one column absorbing the leftover space.
const DIRECTORY_ACTION_COUNT = 5;
const DIRECTORY_ACTION_COLUMN = tableActionColumnWidth(DIRECTORY_ACTION_COUNT);
const DIRECTORY_DATA_COLUMN = `calc((100% - ${DIRECTORY_ACTION_COLUMN}) / 3)`;

type LifecycleConfirmation = {
  user: UserResponse;
};

const EMPTY_EDIT_DRAFT = {
  username: "",
  email: "",
  fullName: "",
  newPassword: "",
};

function normalizePermissions(values: string[]) {
  return [...new Set(values)].sort();
}

function samePermissions(left: string[], right: string[]) {
  const normalizedLeft = normalizePermissions(left);
  const normalizedRight = normalizePermissions(right);
  return normalizedLeft.length === normalizedRight.length
    && normalizedLeft.every((value, index) => value === normalizedRight[index]);
}

function countPermissionChanges(
  roles: ReadonlyArray<{ id: string; permissions: string[] }>,
  value: Record<string, string[]>,
) {
  return roles.reduce((total, role) => {
    const saved = new Set(role.permissions);
    const draft = new Set(value[role.id] ?? []);
    const removed = role.permissions.filter((permission) => !draft.has(permission)).length;
    const added = [...draft].filter((permission) => !saved.has(permission)).length;
    return total + removed + added;
  }, 0);
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? `${parts[0]?.[0] ?? ""}${parts.at(-1)?.[0] ?? ""}` : name.slice(0, 2)).toUpperCase();
}

function accountEmail(username: string) {
  return `${username.trim().toLowerCase()}@maharaja.local`;
}

export function RoleManagementPage() {
  const { t, isRtl } = useFactoryTranslation();
  const { can, user } = useSession();
  const access = useRoleManagement();
  const [draft, setDraft] = React.useState(EMPTY_USER_DRAFT);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);
  // Table search was retired; the directory filter keeps its neutral value.
  const query = "";
  const [selectedPermissions, setSelectedPermissions] = React.useState<Record<string, string[]>>({});
  const [selectedRolePermissions, setSelectedRolePermissions] = React.useState<Record<string, string[]>>({});
  const [permissionEditorUserId, setPermissionEditorUserId] = React.useState<string | null>(null);
  const [savingUserPermissions, setSavingUserPermissions] = React.useState<string | null>(null);
  const [editUserId, setEditUserId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState(EMPTY_EDIT_DRAFT);
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [editError, setEditError] = React.useState<string | null>(null);
  const [pendingLifecycleActions, setPendingLifecycleActions] = React.useState<Record<string, LifecycleAction | undefined>>({});
  const [lifecycleConfirmation, setLifecycleConfirmation] = React.useState<LifecycleConfirmation | null>(null);
  const lifecycleTrigger = React.useRef<HTMLElement | null>(null);
  const [savingRoles, setSavingRoles] = React.useState(false);
  const [roleSaveError, setRoleSaveError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const filteredUsers = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return access.rows;
    return access.rows.filter((row) => [row.fullName, row.username, row.email, row.role]
      .some((value) => value.toLowerCase().includes(normalizedQuery)));
  }, [access.rows, query]);
  const pagination = usePagination(filteredUsers);

  const matrixPermissions = React.useMemo<PermissionMatrixPermission[]>(
    () => access.permissions.map((permission) => localizePermission(permission, t)),
    [access.permissions, t],
  );

  const rolePermissionValue = React.useMemo(() => Object.fromEntries(access.roles.map((role) => [
    role.id,
    selectedRolePermissions[role.id] ?? role.permissions,
  ])), [access.roles, selectedRolePermissions]);

  const dirtyRoleIds = React.useMemo(() => access.roles
    .filter((role) => !samePermissions(role.permissions, rolePermissionValue[role.id] ?? []))
    .map((role) => role.id), [access.roles, rolePermissionValue]);

  const pendingPermissionChangeCount = React.useMemo(
    () => countPermissionChanges(access.roles, rolePermissionValue),
    [access.roles, rolePermissionValue],
  );

  const canManageUsers = can({ allOf: ["users.manage"] });
  const canManageAccess = user?.role === "general_manager" || user?.role === "super_admin";
  const canManageRoles = canManageAccess;
  const generalManagerRoleId = access.roles.find((role) => role.name === "GeneralManager")?.id;
  const effectiveRoleId = draft.roleId || access.roles[0]?.id || "";
  // What the form is still waiting for. Drives both the disabled submit and the hint beside it,
  // so a dead Create button always states which fields are keeping it dead.
  const missingUserFields = [
    draft.fullName.trim() ? null : t("admin.fullName"),
    draft.username.trim() ? null : t("admin.username"),
    draft.password && draft.password.length >= 8 ? null : t("admin.password"),
    effectiveRoleId ? null : t("admin.role"),
  ].filter((label): label is string => label !== null);
  const canCreate = missingUserFields.length === 0;

  async function run(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
      return true;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : t("admin.actionFailed"));
      return false;
    }
  }

  function resetCreateFlow() {
    setDraft({ ...EMPTY_USER_DRAFT, roleId: access.roles[0]?.id ?? "" });
    setCreateError(null);
  }

  async function createUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCreate || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      await access.create({
        ...draft,
        roleId: effectiveRoleId,
        username: draft.username.trim(),
        email: accountEmail(draft.username),
        fullName: draft.fullName.trim(),
      });
      resetCreateFlow();
      setCreateOpen(false);
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : t("admin.userActionFailed"));
    } finally {
      setCreating(false);
    }
  }

  function resetRoleChanges() {
    setRoleSaveError(null);
    setSelectedRolePermissions({});
  }

  async function saveRoleChanges() {
    if (dirtyRoleIds.length === 0 || savingRoles) return;
    setSavingRoles(true);
    setRoleSaveError(null);
    try {
      for (const roleId of dirtyRoleIds) {
        await access.updateRolePermissions(roleId, rolePermissionValue[roleId] ?? []);
      }
      setSelectedRolePermissions({});
    } catch (cause) {
      setRoleSaveError(cause instanceof Error ? cause.message : t("admin.actionFailed"));
    } finally {
      setSavingRoles(false);
    }
  }

  function setUserPermissionEditor(row: UserResponse, open: boolean) {
    if (open) {
      setSelectedPermissions((current) => ({ ...current, [row.id]: row.permissions }));
      setPermissionEditorUserId(row.id);
      return;
    }
    setPermissionEditorUserId((current) => current === row.id ? null : current);
  }

  async function saveUserPermissions(row: UserResponse) {
    setSavingUserPermissions(row.id);
    const saved = await run(() => access.updatePermissions(row.id, selectedPermissions[row.id] ?? []));
    if (saved) setPermissionEditorUserId(null);
    setSavingUserPermissions(null);
  }

  async function updateUserStatus(row: UserResponse, isActive: boolean) {
    if (pendingLifecycleActions[row.id]) return;
    const action: LifecycleAction = isActive ? "activate" : "deactivate";
    setPendingLifecycleActions((current) => ({ ...current, [row.id]: action }));
    try {
      setActionError(null);
      await access.updateStatus(row.id, isActive);
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(t("admin.actionFailed"));
      setActionError(error.message);
      throw error;
    } finally {
      setPendingLifecycleActions((current) => {
        const { [row.id]: _completedAction, ...remaining } = current;
        return remaining;
      });
    }
  }

  function setUserEditor(row: UserResponse, open: boolean) {
    if (open) {
      setEditDraft({ username: row.username, email: row.email, fullName: row.fullName, newPassword: "" });
      setEditError(null);
      setEditUserId(row.id);
      return;
    }
    setEditUserId((current) => (current === row.id ? null : current));
  }

  const editMissingFields = [
    editDraft.fullName.trim() ? null : t("admin.fullName"),
    editDraft.username.trim() ? null : t("admin.username"),
    editDraft.email.trim() ? null : t("Email", "البريد الإلكتروني"),
    editDraft.newPassword === "" || editDraft.newPassword.length >= 8 ? null : t("admin.password"),
  ].filter((label): label is string => label !== null);
  const canSaveEdit = editMissingFields.length === 0;

  async function saveUserEdit(row: UserResponse) {
    if (!canSaveEdit || savingEdit) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      await access.updateProfile(row.id, {
        username: editDraft.username.trim(),
        email: editDraft.email.trim(),
        fullName: editDraft.fullName.trim(),
      });
      if (editDraft.newPassword) {
        await access.changePassword(row.id, editDraft.newPassword);
      }
      setEditUserId(null);
      notify.success(t("Account updated.", "تم تحديث الحساب."));
    } catch (cause) {
      setEditError(cause instanceof Error ? cause.message : t("admin.userActionFailed"));
    } finally {
      setSavingEdit(false);
    }
  }

  function openLifecycleConfirmation(user: UserResponse) {
    lifecycleTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setLifecycleConfirmation({ user });
  }

  function closeLifecycleConfirmation() {
    const trigger = lifecycleTrigger.current;
    lifecycleTrigger.current = null;
    setLifecycleConfirmation(null);
    requestAnimationFrame(() => {
      if (trigger?.isConnected && !trigger.matches(":disabled")) trigger.focus();
    });
  }

  const pendingChangesToast = (
    <PendingChangesToast
      id="role-permission-pending-changes"
      testId="role-permission-pending-changes"
      count={pendingPermissionChangeCount}
      title={t(
        pendingPermissionChangeCount === 1
          ? "admin.pendingPermissionChange"
          : "admin.pendingPermissionChanges",
        { count: pendingPermissionChangeCount },
      )}
      description={roleSaveError ?? t("admin.pendingPermissionChangesDescription")}
      variant={roleSaveError ? "error" : "info"}
      saveLabel={t("admin.saveChanges")}
      savingLabel={t("admin.savingChanges")}
      dismissLabel={t("admin.dismiss")}
      actionsLabel={t("admin.pendingPermissionChangeActions")}
      saving={savingRoles}
      onSave={() => void saveRoleChanges()}
      onDismiss={resetRoleChanges}
    />
  );

  if (access.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["users.read"] }}>
        <>{pendingChangesToast}<PageLoading variant="table" /></>
      </ProtectedRoute>
    );
  }
  if (access.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["users.read"] }}>
        <>{pendingChangesToast}<PageError title={t("admin.roleManagementLoadFailed")} message={access.error ?? ""} /></>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute check={{ allOf: ["users.read"] }}>
      <>
        {pendingChangesToast}
        <PageContainer spacing="loose">
        <PageHeader
          icon={ShieldCheck}
          iconTone="primary"
          title={t("admin.roleManagementTitle")}
          description={t("admin.roleManagementDescription")}
          actions={canManageUsers ? (
            <Dialog
              open={createOpen}
              onOpenChange={(open) => {
                setCreateOpen(open);
                if (!open && !creating) resetCreateFlow();
              }}
            >
              <DialogTrigger asChild>
                <Button size="sm"><UserPlus className="size-3.5" />{t("admin.createNewUser")}</Button>
              </DialogTrigger>
              <DialogContent
                size="lg"
                dir={isRtl ? "rtl" : "ltr"}
                // Only the form scrolls; scrolling the whole content would carry
                // the pinned close button out of view.
                className="grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-4 overflow-hidden"
              >
                <DialogClose asChild>
                  <Button type="button" variant="ghost" size="icon-sm" className="absolute end-3 top-3" aria-label={t("Close", "إغلاق")}>
                    <X aria-hidden="true" />
                  </Button>
                </DialogClose>
                <DialogHeader className="shrink-0 flex-col items-start text-start">
                  <DialogTitle>{t("admin.createNewUser")}</DialogTitle>
                  <DialogDescription>{t("admin.createUserDescription")}</DialogDescription>
                </DialogHeader>
                <form className="min-h-0 space-y-4 overflow-y-auto overscroll-contain" onSubmit={createUser}>
                  <FormGrid columns={2}>
                    <FieldBlock label={t("admin.fullName")} required>
                      <Input required autoFocus autoComplete="name" value={draft.fullName} onChange={(event) => setDraft((current) => ({ ...current, fullName: event.target.value }))} />
                    </FieldBlock>
                    <FieldBlock label={t("admin.role")} required>
                      <Select value={effectiveRoleId} disabled={!canManageRoles} onValueChange={(roleId) => setDraft((current) => ({ ...current, roleId }))}>
                        <SelectTrigger aria-label={t("admin.role")} aria-required="true"><SelectValue /></SelectTrigger>
                        <SelectContent>{access.roles.map((role) => <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </FieldBlock>
                    <FieldBlock label={t("admin.username")} required>
                      <Input required autoComplete="username" value={draft.username} onChange={(event) => setDraft((current) => ({ ...current, username: event.target.value }))} />
                      <p className="text-xs text-muted-foreground">
                        {t(
                          `Sign-in email will be "${draft.username.trim().toLowerCase() || "username"}@maharaja.local". Use English letters, numbers, dots, or hyphens only.`,
                          `سيكون بريد الدخول "${draft.username.trim().toLowerCase() || "اسم المستخدم"}@maharaja.local". استخدم حروفاً إنجليزية وأرقاماً ونقاطاً أو شرطات فقط.`,
                        )}
                      </p>
                    </FieldBlock>
                    <FieldBlock label={t("admin.password")} required>
                      <Input required type="password" autoComplete="new-password" minLength={8} value={draft.password} onChange={(event) => setDraft((current) => ({ ...current, password: event.target.value }))} />
                      <p className="text-xs text-muted-foreground">
                        {t("Must be at least 8 characters — this is checked again at sign-in.", "8 أحرف على الأقل — يُتحقق من ذلك أيضاً عند تسجيل الدخول.")}
                      </p>
                    </FieldBlock>
                  </FormGrid>
                  {createError ? <FieldError message={createError} /> : null}
                  {!canCreate ? (
                    <p role="status" className="text-xs text-muted-foreground">
                      {t("Still needed:", "ما زال مطلوبًا:")} {missingUserFields.join(t(", ", "، "))}
                    </p>
                  ) : null}
                  <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" disabled={creating} onClick={() => setCreateOpen(false)}>{t("admin.cancel")}</Button>
                    <Button type="submit" disabled={!canCreate || creating}>
                      {creating ? <Spinner className="size-3.5" /> : <UserPlus className="size-3.5" />}
                      {creating ? t("admin.creatingUser") : t("admin.createNewUser")}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          ) : null}
        />

        {actionError ? <StatusBanner tone="danger" title={t("admin.userActionFailed")} description={actionError} /> : null}

        <SectionCard
          icon={KeyRound}
          title={t("admin.rolesAndPermissions")}
          description={t("admin.rolesAndPermissionsDescription")}
          contentPadding="bare"
          headerActions={canManageRoles ? (
            <>
              <Button variant="outline" size="sm" disabled={dirtyRoleIds.length === 0 || savingRoles} onClick={resetRoleChanges}>
                <RotateCcw className="size-3.5" />{t("admin.resetChanges")}
              </Button>
              <Button size="sm" disabled={dirtyRoleIds.length === 0 || savingRoles} onClick={() => void saveRoleChanges()}>
                {savingRoles ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}
                {t("admin.saveRoleChanges")}
              </Button>
            </>
          ) : null}
        >
          <DataTableScroll>
            <PermissionMatrix
              roles={access.roles}
              permissions={matrixPermissions}
              value={rolePermissionValue}
              disabled={!canManageRoles || savingRoles}
              permissionColumnLabel={t("admin.permission")}
              emptyLabel={t("admin.noPermissions")}
              scrollLabel={t("admin.rolePermissionMatrix")}
              getCheckboxLabel={(role, permission) => t("admin.permissionToggleLabel", { role: role.name, permission: permission.name })}
              showCodes={!isRtl}
              onPermissionChange={(roleId, permissionCode, checked) => {
                if (roleId === generalManagerRoleId) return;
                setRoleSaveError(null);
                setSelectedRolePermissions((current) => {
                  const existing = current[roleId] ?? rolePermissionValue[roleId] ?? [];
                  return {
                    ...current,
                    [roleId]: checked
                      ? [...new Set([...existing, permissionCode])]
                      : existing.filter((code) => code !== permissionCode),
                  };
                });
              }}
            />
          </DataTableScroll>
        </SectionCard>

        <SectionCard
          icon={Users}
          title={t("admin.userDirectory")}
          description={t("admin.userDirectoryDescription")}
          contentPadding="bare"

        >
          <DataTableScroll divider>
            <Table className="min-w-[53rem] table-fixed" scrollLabel={t("admin.userDirectory")}>
              <colgroup>
                <col style={{ width: DIRECTORY_DATA_COLUMN }} />
                <col style={{ width: DIRECTORY_DATA_COLUMN }} />
                <col style={{ width: DIRECTORY_DATA_COLUMN }} />
                <col style={{ width: DIRECTORY_ACTION_COLUMN }} />
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead sticky="start" scope="col" className="ps-4">{t("admin.user")}</TableHead>
                  <TableHead scope="col">{t("admin.role")}</TableHead>
                  <TableHead scope="col">{t("admin.permissionOverrides")}</TableHead>
                  <TableActionHead actionCount={5}>{t("admin.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell sticky="start" className="ps-4">
                      <div className="flex items-center gap-3">
                        <Avatar size="sm" className="shrink-0"><AvatarFallback>{initials(row.fullName)}</AvatarFallback></Avatar>
                        <div className="min-w-0">
                          <div className="truncate font-medium">{row.fullName}</div>
                          <div className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                            <span dir="ltr" className="truncate">@{row.username}</span>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr" className="truncate">{row.email}</span>
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select value={row.roleId} disabled={!canManageRoles} onValueChange={(roleId) => void run(() => access.updateRole(row.id, roleId))}>
                        <SelectTrigger aria-label={t("admin.roleForUser", { name: row.fullName })}><SelectValue /></SelectTrigger>
                        <SelectContent>{access.roles.map((role) => <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{row.permissions.length}</Badge>
                    </TableCell>
                    <TableActionCell
                      actionCount={5}
                      label={t("admin.userActionsFor", { name: row.fullName })}
                    >
                      <Dialog open={editUserId === row.id} onOpenChange={(open) => setUserEditor(row, open)}>
                        <DialogTrigger asChild>
                          <TableActionButton
                            label={`${t("Edit credentials", "تعديل بيانات الدخول")} — ${row.fullName}`}
                            disabled={!canManageUsers}
                          >
                            <Pencil aria-hidden="true" />
                          </TableActionButton>
                        </DialogTrigger>
                        <DialogContent
                          size="lg"
                          dir={isRtl ? "rtl" : "ltr"}
                          className="grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-4 overflow-hidden"
                        >
                          <DialogClose asChild>
                            <Button type="button" variant="ghost" size="icon-sm" className="absolute end-3 top-3" aria-label={t("Close", "إغلاق")}>
                              <X aria-hidden="true" />
                            </Button>
                          </DialogClose>
                          <DialogHeader className="shrink-0 flex-col items-start text-start">
                            <DialogTitle>{t("Edit credentials", "تعديل بيانات الدخول")}</DialogTitle>
                            <DialogDescription>{t("Update this user's username, email, full name, or password.", "تحديث اسم المستخدم أو البريد الإلكتروني أو الاسم الكامل أو كلمة المرور لهذا المستخدم.")}</DialogDescription>
                          </DialogHeader>
                          <form
                            className="min-h-0 space-y-4 overflow-y-auto overscroll-contain"
                            onSubmit={(event) => {
                              event.preventDefault();
                              void saveUserEdit(row);
                            }}
                          >
                            <FormGrid columns={2}>
                              <FieldBlock label={t("admin.fullName")} required>
                                <Input required autoFocus autoComplete="name" value={editDraft.fullName} onChange={(event) => setEditDraft((current) => ({ ...current, fullName: event.target.value }))} />
                              </FieldBlock>
                              <FieldBlock label={t("admin.username")} required>
                                <Input required autoComplete="username" value={editDraft.username} onChange={(event) => setEditDraft((current) => ({ ...current, username: event.target.value }))} />
                              </FieldBlock>
                              <FieldBlock label={t("Email", "البريد الإلكتروني")} required>
                                <Input required type="email" autoComplete="email" value={editDraft.email} onChange={(event) => setEditDraft((current) => ({ ...current, email: event.target.value }))} />
                              </FieldBlock>
                              <FieldBlock label={t("New password", "كلمة مرور جديدة")}>
                                <Input type="password" autoComplete="new-password" minLength={8} placeholder={t("Leave blank to keep current password", "اتركه فارغاً للاحتفاظ بكلمة المرور الحالية")} value={editDraft.newPassword} onChange={(event) => setEditDraft((current) => ({ ...current, newPassword: event.target.value }))} />
                                <p className="text-xs text-muted-foreground">
                                  {t("Optional — at least 8 characters if set.", "اختياري — 8 أحرف على الأقل إن أُدخلت.")}
                                </p>
                              </FieldBlock>
                            </FormGrid>
                            {editError ? <FieldError message={editError} /> : null}
                            {!canSaveEdit ? (
                              <p role="status" className="text-xs text-muted-foreground">
                                {t("Still needed:", "ما زال مطلوبًا:")} {editMissingFields.join(t(", ", "، "))}
                              </p>
                            ) : null}
                            <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                              <Button type="button" variant="outline" disabled={savingEdit} onClick={() => setUserEditor(row, false)}>{t("admin.cancel")}</Button>
                              <Button type="submit" disabled={!canSaveEdit || savingEdit}>
                                {savingEdit ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}
                                {savingEdit ? t("Saving…", "جارٍ الحفظ…") : t("Save changes", "حفظ التغييرات")}
                              </Button>
                            </div>
                          </form>
                        </DialogContent>
                      </Dialog>
                      <Dialog open={permissionEditorUserId === row.id} onOpenChange={(open) => setUserPermissionEditor(row, open)}>
                        <DialogTrigger asChild>
                          <TableActionButton
                            label={t("admin.editPermissions")}
                            disabled={!canManageAccess || row.role === "GeneralManager"}
                            loading={savingUserPermissions === row.id}
                          >
                            <SlidersHorizontal aria-hidden="true" />
                          </TableActionButton>
                        </DialogTrigger>
                        <DialogContent
                          size="lg"
                          dir={isRtl ? "rtl" : "ltr"}
                          className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-hidden"
                        >
                          <DialogClose asChild>
                            <Button type="button" variant="ghost" size="icon-sm" className="absolute end-3 top-3" aria-label={t("Close", "إغلاق")}>
                              <X aria-hidden="true" />
                            </Button>
                          </DialogClose>
                          <DialogHeader className="shrink-0 flex-col items-start text-start">
                            <DialogTitle>{t("admin.permissionsForUser", { name: row.fullName })}</DialogTitle>
                            <DialogDescription>{t("admin.permissionOverridesDescription")}</DialogDescription>
                          </DialogHeader>
                          <div className="min-h-0 flex-1 overflow-y-auto pe-1">
                            <PermissionChecklist
                              permissions={matrixPermissions}
                              value={selectedPermissions[row.id] ?? []}
                              emptyLabel={t("admin.noPermissions")}
                              disabled={savingUserPermissions === row.id}
                              showCodes={!isRtl}
                              getCheckboxLabel={(permission) => permission.name}
                              onPermissionChange={(permissionCode, checked) => setSelectedPermissions((current) => {
                                const existing = current[row.id] ?? [];
                                return {
                                  ...current,
                                  [row.id]: checked
                                    ? [...new Set([...existing, permissionCode])]
                                    : existing.filter((code) => code !== permissionCode),
                                };
                              })}
                            />
                          </div>
                          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                            <Button className="w-full sm:w-auto" variant="outline" disabled={savingUserPermissions === row.id} onClick={() => setUserPermissionEditor(row, false)}>{t("admin.cancel")}</Button>
                            <Button className="w-full sm:w-auto" disabled={savingUserPermissions === row.id} onClick={() => void saveUserPermissions(row)}>
                              {savingUserPermissions === row.id ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}
                              {t("admin.savePermissions")}
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <TableActionButton
                        label={t("admin.activateUser", { name: row.fullName })}
                        disabled={!canManageUsers || row.isActive || Boolean(pendingLifecycleActions[row.id])}
                        loading={pendingLifecycleActions[row.id] === "activate"}
                        onClick={() => void updateUserStatus(row, true).catch(() => undefined)}
                      >
                        <UserCheck aria-hidden="true" />
                      </TableActionButton>
                      <TableActionButton
                        label={t("admin.deactivateUser", { name: row.fullName })}
                        disabled={!canManageUsers || !row.isActive || Boolean(pendingLifecycleActions[row.id])}
                        loading={pendingLifecycleActions[row.id] === "deactivate"}
                        onClick={() => openLifecycleConfirmation(row)}
                      >
                        <UserX aria-hidden="true" />
                      </TableActionButton>
                    </TableActionCell>
                  </TableRow>
                ))}
                {filteredUsers.length === 0 ? <TableEmptyRow colSpan={4} message={query ? t("admin.noUsersMatch") : t("admin.noUsers")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </SectionCard>

        {lifecycleConfirmation ? (
          <DestructiveActionDialog
            open
            onOpenChange={(open) => {
              if (!open) closeLifecycleConfirmation();
            }}
            title={t("admin.deactivateUserDialogTitle", { name: lifecycleConfirmation.user.fullName })}
            description={t("admin.deactivateUserDialogDescription", { name: lifecycleConfirmation.user.fullName })}
            consequence={t("admin.deactivateUserDialogConsequence")}
            cancelLabel={t("admin.cancel")}
            confirmLabel={t("admin.confirmDeactivateUser")}
            pendingLabel={t("admin.deactivatingUser")}
            fallbackErrorMessage={t("admin.userActionFailed")}
            dir={isRtl ? "rtl" : "ltr"}
            onConfirm={async () => {
              await updateUserStatus(lifecycleConfirmation.user, false);
              notify.success(t("admin.userDeactivatedSuccess", { name: lifecycleConfirmation.user.fullName }));
            }}
          />
        ) : null}
        </PageContainer>
      </>
    </ProtectedRoute>
  );
}
