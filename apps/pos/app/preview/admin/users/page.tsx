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
import { branchApi, type Outlet, type PosUser, type RoleId } from "@/lib/branch-api";
import { Can } from "@/lib/guards";
import { outletLabel } from "@/lib/outlets";
import { ROLE_IDS } from "@/lib/permissions";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";

type Draft = { id: string | null; name: string; username: string; role: RoleId; outlets: string[]; defaultOutlet: string };

const EMPTY_DRAFT: Draft = { id: null, name: "", username: "", role: "waiter", outlets: [], defaultOutlet: "" };

function UserGrid({ users, outlets, onChange }: { users: PosUser[]; outlets: Outlet[]; onChange: (users: PosUser[]) => void }) {
  const { t, language } = usePosTranslation();
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const visible = users.filter((u) => `${u.name} ${u.username}`.toLowerCase().includes(query.trim().toLowerCase()));
  const activeManagers = users.filter((u) => u.role === "manager" && u.active).length;

  const outletName = (id: string) => {
    const outlet = outlets.find((o) => o.id === id);
    return outlet ? outletLabel(outlet, language) : id;
  };
  const outletOptions = outlets.filter((o) => o.active).map((o) => ({ value: o.id, label: outletLabel(o, language) }));

  async function toggleActive(user: PosUser) {
    const result = await attempt(() => branchApi.updateUser(user.id, { active: !user.active }));
    if (result.ok) onChange(users.map((u) => (u.id === user.id ? result.value : u)));
  }

  function openDialog(next: Draft) {
    setSubmitted(false);
    setDraft(next);
  }

  // Keep the default outlet valid: it must always be one of the selected outlets.
  function setOutlets(selected: string[]) {
    setDraft((d) => {
      if (!d) return d;
      const defaultOutlet = selected.includes(d.defaultOutlet) ? d.defaultOutlet : (selected[0] ?? "");
      return { ...d, outlets: selected, defaultOutlet };
    });
  }

  async function save() {
    setSubmitted(true);
    if (!draft || !draft.name.trim() || draft.outlets.length === 0 || !draft.defaultOutlet) return;
    const input = { name: draft.name.trim(), username: draft.username.trim(), role: draft.role, outlets: draft.outlets, defaultOutlet: draft.defaultOutlet };
    setBusy(true);
    const result = await attempt(() => (draft.id ? branchApi.updateUser(draft.id, input) : branchApi.addUser(input)));
    setBusy(false);
    if (!result.ok) return;
    onChange(draft.id ? users.map((u) => (u.id === draft.id ? result.value : u)) : [...users, result.value]);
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
                <TableHead>{t("users.defaultOutlet")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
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
                  <TableCell>{t(`role.${user.role}`)}</TableCell>
                  <TableCell className="whitespace-normal">
                    <div className="flex flex-wrap gap-1">
                      {user.outlets.map((id) => (
                        <Badge key={id} variant="outline">{outletName(id)}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{outletName(user.defaultOutlet)}</TableCell>
                  <TableCell>
                    <Badge variant={user.active ? "success" : "secondary"}>
                      {user.active ? t("common.active") : t("common.inactive")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Can check={can("admin.users")}>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          openDialog({ id: user.id, name: user.name, username: user.username, role: user.role, outlets: user.outlets, defaultOutlet: user.defaultOutlet })
                        }
                      >
                        <Pencil /> {t("common.edit")}
                      </Button>{" "}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={user.active && user.role === "manager" && activeManagers <= 1}
                        title={user.active && user.role === "manager" && activeManagers <= 1 ? t("users.lastManager") : undefined}
                        onClick={() => toggleActive(user)}
                      >
                        {user.active ? t("common.deactivate") : t("common.activate")}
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
            <DialogDescription>{t("users.dialog.desc")}</DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="user-name">{t("users.name")}</Label>
                <Input id="user-name" value={draft.name} aria-invalid={submitted && !draft.name.trim()} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                {fieldError(submitted && !draft.name.trim(), "users.error.name")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="user-username">{t("users.username")}</Label>
                <Input id="user-username" dir="ltr" value={draft.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("users.role")}</Label>
                <Select value={draft.role} onValueChange={(role) => setDraft({ ...draft, role: role as RoleId })}>
                  <SelectTrigger aria-label={t("users.role")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_IDS.map((id) => (
                      <SelectItem key={id} value={id}>
                        {t(`role.${id}`)}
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
                  onValueChange={setOutlets}
                  summaryLabel={(count) => t("users.outletsSummary", { count })}
                  clearLabel={t("users.clear")}
                />
                {fieldError(submitted && draft.outlets.length === 0, "users.error.outlets")}
              </div>
              <div className="space-y-1.5">
                <Label>{t("users.defaultOutlet")}</Label>
                <Select value={draft.defaultOutlet} disabled={draft.outlets.length === 0} onValueChange={(defaultOutlet) => setDraft({ ...draft, defaultOutlet })}>
                  <SelectTrigger aria-label={t("users.defaultOutlet")}>
                    <SelectValue placeholder={t("users.pickDefault")} />
                  </SelectTrigger>
                  <SelectContent>
                    {outletOptions
                      .filter((o) => draft.outlets.includes(o.value))
                      .map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{t("users.defaultOutletHint")}</p>
                {fieldError(submitted && draft.outlets.length > 0 && !draft.defaultOutlet, "users.error.default")}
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
