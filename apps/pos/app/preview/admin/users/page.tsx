"use client";

import * as React from "react";
import { Pencil, Plus, Users } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  FilterMultiSelect,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { can } from "@/lib/auth";
import { branchApi, type Outlet, type PosUser } from "@/lib/branch-api";
import { Can } from "@/lib/guards";
import { outletLabel } from "@/lib/outlets";
import { POS_ROLES } from "@/lib/permissions";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";

type Draft = { id: string | null; name: string; username: string; email: string; password: string; roleId: string; outlets: string[] };

const EMPTY_DRAFT: Draft = { id: null, name: "", username: "", email: "", password: "", roleId: POS_ROLES[0].id, outlets: [] };

function UserGrid({ users, outlets, onChange }: { users: PosUser[]; outlets: Outlet[]; onChange: (users: PosUser[]) => void }) {
  const { t } = usePosTranslation();
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const visible = users.filter((u) => `${u.name} ${u.username}`.toLowerCase().includes(query.trim().toLowerCase()));

  const outletName = (id: string) => {
    const outlet = outlets.find((o) => o.id === id);
    return outlet ? outletLabel(outlet) : id;
  };
  const outletOptions = outlets.filter((o) => o.active).map((o) => ({ value: o.id, label: outletLabel(o) }));
  const roleLabel = (name: string) => {
    const text = t(`role.${name}`);
    return text === `role.${name}` ? name : text;
  };

  function openDialog(next: Draft) {
    setSubmitted(false);
    setDraft(next);
  }

  const missing = (d: Draft) => ({
    name: !d.name.trim(),
    username: !d.username.trim(),
    email: !d.email.trim(),
    password: d.password.length < 8,
    outlets: d.outlets.length === 0,
  });

  async function save() {
    setSubmitted(true);
    if (!draft) return;
    const bad = missing(draft);
    if (draft.id ? bad.outlets : Object.values(bad).some(Boolean)) return;
    setBusy(true);
    const editing = draft.id ? users.find((u) => u.id === draft.id) : undefined;
    const result = await attempt(() =>
      editing
        ? branchApi.updateUser(editing, { roleId: draft.roleId, outlets: draft.outlets })
        : branchApi.addUser({ name: draft.name.trim(), username: draft.username.trim(), email: draft.email.trim(), password: draft.password, roleId: draft.roleId, outlets: draft.outlets }),
    );
    setBusy(false);
    if (!result.ok) return;
    onChange(editing ? users.map((u) => (u.id === editing.id ? result.value : u)) : [...users, result.value]);
    setDraft(null);
  }

  const fieldError = (show: boolean, key: string) =>
    show ? (
      <p role="alert" className="text-xs text-danger-foreground">
        {t(key)}
      </p>
    ) : null;

  const addButton = (
    <Can check={can("admin.users")}>
      <Button onClick={() => openDialog(EMPTY_DRAFT)}>
        <Plus /> {t("users.add")}
      </Button>
    </Can>
  );
  const bad = draft ? missing(draft) : null;

  return (
    <>
      {users.length === 0 ? <EmptyState icon={Users} title={t("users.emptyTitle")} description={t("users.emptyDesc")} action={addButton} /> : null}
      <div className={users.length === 0 ? "hidden" : "mb-3 flex flex-wrap items-center justify-between gap-3"}>
        <Input aria-label={t("users.search")} placeholder={t("users.search")} value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-sm" />
        {addButton}
      </div>
      <Card className={users.length === 0 ? "hidden" : undefined}>
        <CardContent>
          <Table layout="content">
            <TableHeader>
              <TableRow>
                <TableHead>{t("users.name")}</TableHead>
                <TableHead>{t("users.role")}</TableHead>
                <TableHead>{t("users.outlets")}</TableHead>
                <TableHead>{t("common.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="font-medium">{user.name}</div>
                    <div dir="ltr" className="text-start text-xs text-muted-foreground">{user.username}</div>
                  </TableCell>
                  <TableCell>{roleLabel(user.role)}</TableCell>
                  <TableCell className="whitespace-normal">
                    <div className="flex flex-wrap gap-1">
                      {user.outlets.map((id) => (
                        <Badge key={id} variant="outline">{outletName(id)}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Can check={can("admin.users")}>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openDialog({ id: user.id, name: user.name, username: user.username, email: "", password: "", roleId: user.roleId, outlets: user.outlets })}
                      >
                        <Pencil /> {t("common.edit")}
                      </Button>
                    </Can>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {visible.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">{t("users.noMatch")}</p> : null}
        </CardContent>
      </Card>

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? t("users.dialog.editTitle") : t("users.dialog.addTitle")}</DialogTitle>
            <DialogDescription>{draft?.id ? t("users.dialog.editDesc") : t("users.dialog.desc")}</DialogDescription>
          </DialogHeader>
          {draft && bad ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="user-name">{t("users.name")}</Label>
                <Input id="user-name" value={draft.name} disabled={Boolean(draft.id)} aria-invalid={submitted && bad.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                {fieldError(submitted && bad.name && !draft.id, "users.error.name")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="user-username">{t("users.username")}</Label>
                <Input id="user-username" dir="ltr" value={draft.username} disabled={Boolean(draft.id)} aria-invalid={submitted && bad.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} />
                {fieldError(submitted && bad.username && !draft.id, "users.error.username")}
              </div>
              {draft.id ? null : (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="user-email">{t("users.email")}</Label>
                    <Input id="user-email" dir="ltr" type="email" value={draft.email} aria-invalid={submitted && bad.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
                    {fieldError(submitted && bad.email, "users.error.email")}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="user-password">{t("users.password")}</Label>
                    <Input id="user-password" dir="ltr" type="password" autoComplete="new-password" value={draft.password} aria-invalid={submitted && bad.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} />
                    {fieldError(submitted && bad.password, "users.error.password")}
                  </div>
                </>
              )}
              <div className="space-y-1.5">
                <Label>{t("users.role")}</Label>
                <Select value={draft.roleId} onValueChange={(roleId) => setDraft({ ...draft, roleId })}>
                  <SelectTrigger aria-label={t("users.role")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {POS_ROLES.filter((r) => r.name !== "PosAdmin").map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {roleLabel(r.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("users.outlets")}</Label>
                <FilterMultiSelect
                  width="full"
                  label={t("users.outletsLabel")}
                  placeholder={t("users.outletsPlaceholder")}
                  options={outletOptions}
                  value={draft.outlets}
                  onValueChange={(outlets) => setDraft({ ...draft, outlets })}
                  summaryLabel={(count) => t("users.outletsSummary", { count })}
                  clearLabel={t("users.clear")}
                />
                {fieldError(submitted && bad.outlets, "users.error.outlets")}
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t("common.cancel")}</Button>
            </DialogClose>
            <Button onClick={save} loading={busy}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function UsersPage() {
  const { t } = usePosTranslation();
  const users = useBranchQuery(branchApi.listUsers);
  const outlets = useBranchQuery(branchApi.listOutlets);
  const query = { reload: () => (users.reload(), outlets.reload()) };

  return (
    <AdminPage
      title={t("users.title")}
      subtitle={t("users.subtitle")}
      query={query}
      permission={can("admin.users")}
      back={{ href: "/preview/admin", label: t("common.backToAdmin") }}
      next={{ href: "/preview/admin/roles", label: t("admin.hub.roles") }}
      appName={t("nav.admin")}
      width="max-w-6xl"
    >
      <QueryView query={users} emptyTitle={t("users.emptyTitle")} isEmpty={() => false}>
        {(list) => <UserGrid users={list} outlets={outlets.data ?? []} onChange={users.setData} />}
      </QueryView>
    </AdminPage>
  );
}
