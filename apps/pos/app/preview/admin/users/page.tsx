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
import { usePosTranslation } from "@/lib/use-pos-translation";
import { addAudit, OUTLETS, PreviewPage, ROLE_IDS, SEED_USERS, useResolve, type PreviewUser, type RoleId } from "../_parts";

type Draft = { id: string | null; name: string; username: string; role: RoleId; outlets: string[]; defaultOutlet: string };

const EMPTY_DRAFT: Draft = { id: null, name: "", username: "", role: "waiter", outlets: [], defaultOutlet: "" };

export default function UsersPreview() {
  const { t } = usePosTranslation();
  const resolve = useResolve();
  const [users, setUsers] = React.useState<PreviewUser[]>(SEED_USERS);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const visible = users.filter((u) => `${u.name} ${u.username}`.toLowerCase().includes(query.trim().toLowerCase()));
  const activeManagers = users.filter((u) => u.role === "manager" && u.active).length;

  function toggleActive(user: PreviewUser) {
    setUsers((current) => current.map((u) => (u.id === user.id ? { ...u, active: !u.active } : u)));
    addAudit({
      event: user.active ? "audit.event.userDeactivated" : "audit.event.userActivated",
      params: { user: user.name },
      actor: "Mona Kamal",
      changes: [{ field: "audit.field.status", before: user.active ? "@common.active" : "@common.inactive", after: user.active ? "@common.inactive" : "@common.active" }],
    });
  }

  const outletOptions = OUTLETS.map((o) => ({ value: o.id, label: resolve(o.name) }));
  const outletName = (id: string) => resolve(OUTLETS.find((o) => o.id === id)?.name ?? id);

  function openDialog(next: Draft) {
    setSubmitted(false);
    setDraft(next);
  }

  // Keep the default outlet valid: it must always be one of the selected outlets.
  function setOutlets(outlets: string[]) {
    setDraft((d) => {
      if (!d) return d;
      const defaultOutlet = outlets.includes(d.defaultOutlet) ? d.defaultOutlet : (outlets[0] ?? "");
      return { ...d, outlets, defaultOutlet };
    });
  }

  function save() {
    setSubmitted(true);
    if (!draft || !draft.name.trim() || draft.outlets.length === 0 || !draft.defaultOutlet) return;
    const saved: PreviewUser = {
      id: draft.id ?? `u${Date.now()}`,
      name: draft.name.trim(),
      username: draft.username.trim() || draft.name.trim().toLowerCase().replace(/\s+/g, "."),
      role: draft.role,
      outlets: draft.outlets,
      defaultOutlet: draft.defaultOutlet,
      active: true,
    };
    const previous = users.find((u) => u.id === saved.id);
    if (!previous) {
      addAudit({
        event: "audit.event.userCreated",
        params: { user: saved.name, role: `@role.${saved.role}` },
        actor: "Mona Kamal",
      });
    } else if (previous.role !== saved.role) {
      addAudit({
        event: "audit.event.roleChanged",
        params: { user: saved.name, from: `@role.${previous.role}`, to: `@role.${saved.role}` },
        actor: "Mona Kamal",
        changes: [{ field: "audit.field.role", before: `@role.${previous.role}`, after: `@role.${saved.role}` }],
      });
    }
    setUsers((current) => (previous ? current.map((u) => (u.id === saved.id ? saved : u)) : [...current, saved]));
    setDraft(null);
  }

  const addButton = (
    <Button onClick={() => openDialog(EMPTY_DRAFT)}>
      <Plus /> {t("users.add")}
    </Button>
  );

  const fieldError = (show: boolean, key: string) =>
    show ? (
      <p role="alert" className="text-xs text-danger-foreground">
        {t(key)}
      </p>
    ) : null;

  return (
    <PreviewPage
      title={t("users.title")}
      subtitle={t("users.subtitle")}
      actions={addButton}
      emptyIcon={Users}
      emptyTitle={t("users.emptyTitle")}
      emptyDesc={t("users.emptyDesc")}
      emptyAction={addButton}
      next={{ href: "/preview/admin/roles", label: t("admin.hub.roles") }}
    >
      <Input
        aria-label={t("users.search")}
        placeholder={t("users.search")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-3 max-w-sm"
      />
      <Card>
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
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        openDialog({
                          id: user.id,
                          name: user.name,
                          username: user.username,
                          role: user.role,
                          outlets: user.outlets,
                          defaultOutlet: user.defaultOutlet,
                        })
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
                <Input
                  id="user-name"
                  value={draft.name}
                  aria-invalid={submitted && !draft.name.trim()}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
                {fieldError(submitted && !draft.name.trim(), "users.error.name")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="user-username">{t("users.username")}</Label>
                <Input
                  id="user-username"
                  dir="ltr"
                  value={draft.username}
                  onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                />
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
                <Select
                  value={draft.defaultOutlet}
                  disabled={draft.outlets.length === 0}
                  onValueChange={(defaultOutlet) => setDraft({ ...draft, defaultOutlet })}
                >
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
            <Button onClick={save}>{t("common.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PreviewPage>
  );
}
