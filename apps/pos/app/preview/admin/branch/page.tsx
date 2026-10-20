"use client";

import * as React from "react";
import { Plus, Store } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  notify,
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
import { branchApi, type Branch, type Outlet, type OutletType, type PosUser } from "@/lib/branch-api";
import { Can } from "@/lib/guards";
import { outletLabel } from "@/lib/outlets";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";

const TYPES: OutletType[] = ["dineIn", "counter", "delivery"];

const FIELDS = [
  { key: "name", label: "branch.name" },
  { key: "legalName", label: "branch.legalName" },
  { key: "taxNumber", label: "branch.taxNumber", ltr: true },
  { key: "phone", label: "branch.phone", ltr: true },
  { key: "address", label: "branch.address" },
] as const;

function ProfileCard({ branch, onSaved }: { branch: Branch; onSaved: (branch: Branch) => void }) {
  const { t } = usePosTranslation();
  const [draft, setDraft] = React.useState<Branch>(branch);
  const [busy, setBusy] = React.useState(false);

  async function save() {
    setBusy(true);
    const result = await attempt(() => branchApi.saveBranch(draft));
    setBusy(false);
    if (!result.ok) return;
    onSaved(result.value);
    notify.success(t("common.saved"));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("branch.profile")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <Label htmlFor={`branch-${f.key}`}>{t(f.label)}</Label>
            <Input
              id={`branch-${f.key}`}
              dir={"ltr" in f ? "ltr" : undefined}
              value={draft[f.key]}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
            />
          </div>
        ))}
        <Can check={can("admin.users")}>
          <Button className="w-full" loading={busy} onClick={save}>
            {t("common.save")}
          </Button>
        </Can>
      </CardContent>
    </Card>
  );
}

function OutletDialog({ open, onOpenChange, onAdded }: { open: boolean; onOpenChange: (open: boolean) => void; onAdded: (outlet: Outlet) => void }) {
  const { t } = usePosTranslation();
  const [name, setName] = React.useState("");
  const [nameAr, setNameAr] = React.useState("");
  const [code, setCode] = React.useState("");
  const [type, setType] = React.useState<OutletType>("counter");
  const [busy, setBusy] = React.useState(false);

  async function add() {
    if (!name.trim() || !code.trim()) return;
    setBusy(true);
    const result = await attempt(() => branchApi.addOutlet({ name: name.trim(), nameAr: nameAr.trim() || name.trim(), code, type }));
    setBusy(false);
    if (!result.ok) return;
    onAdded(result.value);
    setName("");
    setNameAr("");
    setCode("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("branch.dialog.title")}</DialogTitle>
          <DialogDescription>{t("branch.dialog.desc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="outlet-name">{t("branch.outletName")}</Label>
            <Input id="outlet-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="outlet-name-ar">{t("branch.outletNameAr")}</Label>
            <Input id="outlet-name-ar" dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="outlet-code">{t("branch.outletCode")}</Label>
            <Input id="outlet-code" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("branch.outletType")}</Label>
            <Select value={type} onValueChange={(v) => setType(v as OutletType)}>
              <SelectTrigger aria-label={t("branch.outletType")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((v) => (
                  <SelectItem key={v} value={v}>
                    {t(`branch.type.${v}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t("common.cancel")}</Button>
          </DialogClose>
          <Button onClick={add} loading={busy}>
            {t("common.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function BranchPage() {
  const { t, language } = usePosTranslation();
  const branch = useBranchQuery(branchApi.getBranch);
  const outlets = useBranchQuery(branchApi.listOutlets);
  const users = useBranchQuery(branchApi.listUsers);
  const [open, setOpen] = React.useState(false);
  const query = { reload: () => (branch.reload(), outlets.reload(), users.reload()) };

  async function toggle(outlet: Outlet, list: Outlet[]) {
    const result = await attempt(() => branchApi.setOutletActive(outlet.id, !outlet.active));
    if (result.ok) outlets.setData(list.map((o) => (o.id === outlet.id ? result.value : o)));
  }

  const addButton = (
    <Can check={can("admin.users")}>
      <Button onClick={() => setOpen(true)}>
        <Plus /> {t("branch.addOutlet")}
      </Button>
    </Can>
  );
  const usersIn = (id: string) => (users.data ?? ([] as PosUser[])).filter((u) => u.outlets.includes(id)).length;

  return (
    <AdminPage
      title={t("branch.title")}
      subtitle={t("branch.subtitle")}
      query={query}
      permission={can("admin.users")}
      back={{ href: "/preview/admin", label: t("common.backToAdmin") }}
      next={{ href: "/preview/admin/users", label: t("admin.hub.users") }}
      appName={t("nav.admin")}
      width="max-w-6xl"
    >
      <QueryView query={branch} emptyTitle={t("branch.emptyTitle")} emptyDesc={t("branch.emptyDesc")} emptyIcon={Store} isEmpty={() => false}>
        {(profile) => (
          <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
            <ProfileCard branch={profile} onSaved={branch.setData} />
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>{t("branch.outlets")}</CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">{t("branch.outletsHint")}</p>
                  </div>
                  {addButton}
                </div>
              </CardHeader>
              <CardContent>
                <QueryView query={outlets} emptyTitle={t("branch.emptyTitle")} emptyDesc={t("branch.emptyDesc")} emptyIcon={Store} emptyAction={addButton}>
                  {(list) => (
                    <Table layout="content">
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t("branch.outletName")}</TableHead>
                          <TableHead>{t("branch.outletCode")}</TableHead>
                          <TableHead>{t("branch.outletType")}</TableHead>
                          <TableHead>{t("branch.outletUsers")}</TableHead>
                          <TableHead>{t("common.status")}</TableHead>
                          <TableHead>{t("common.actions")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {list.map((outlet) => (
                          <TableRow key={outlet.id}>
                            <TableCell className="font-medium">{outletLabel(outlet, language)}</TableCell>
                            <TableCell dir="ltr" className="text-start">{outlet.code}</TableCell>
                            <TableCell>{t(`branch.type.${outlet.type}`)}</TableCell>
                            <TableCell>{usersIn(outlet.id)}</TableCell>
                            <TableCell>
                              <Badge variant={outlet.active ? "success" : "secondary"}>
                                {outlet.active ? t("common.active") : t("common.inactive")}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Can check={can("admin.users")}>
                                <Button size="sm" variant="outline" onClick={() => toggle(outlet, list)}>
                                  {outlet.active ? t("common.deactivate") : t("common.activate")}
                                </Button>
                              </Can>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </QueryView>
              </CardContent>
            </Card>
          </div>
        )}
      </QueryView>
      <OutletDialog open={open} onOpenChange={setOpen} onAdded={(o) => outlets.setData([...(outlets.data ?? []), o])} />
    </AdminPage>
  );
}
