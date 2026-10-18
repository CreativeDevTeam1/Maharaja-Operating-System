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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { OUTLETS, PreviewPage, SEED_USERS, useResolve } from "../_parts";

function TextField({ id, label, defaultValue, dir }: { id: string; label: string; defaultValue?: string; dir?: "ltr" }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} dir={dir} defaultValue={defaultValue} />
    </div>
  );
}

export default function BranchPreview() {
  const { t } = usePosTranslation();
  const resolve = useResolve();
  const [outlets, setOutlets] = React.useState(OUTLETS);
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [code, setCode] = React.useState("");
  const [saved, setSaved] = React.useState(false);

  function addOutlet() {
    if (!name.trim() || !code.trim()) return;
    setOutlets((current) => [
      ...current,
      { id: `o${current.length + 1}`, name: name.trim(), code: code.trim().toUpperCase(), type: "@branch.type.counter", active: true },
    ]);
    setName("");
    setCode("");
    setOpen(false);
  }

  const addButton = (
    <Button onClick={() => setOpen(true)}>
      <Plus /> {t("branch.addOutlet")}
    </Button>
  );

  return (
    <PreviewPage
      title={t("branch.title")}
      subtitle={t("branch.subtitle")}
      emptyIcon={Store}
      emptyTitle={t("branch.emptyTitle")}
      emptyDesc={t("branch.emptyDesc")}
      emptyAction={addButton}
      next={{ href: "/preview/admin/users", label: t("admin.hub.users") }}
    >
      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("branch.profile")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <TextField id="branch-name" label={t("branch.name")} defaultValue={t("branch.nameValue")} />
            <TextField id="branch-legal" label={t("branch.legalName")} defaultValue={t("branch.legalNameValue")} />
            <TextField id="branch-tax" label={t("branch.taxNumber")} defaultValue="123-456-789" dir="ltr" />
            <TextField id="branch-phone" label={t("branch.phone")} defaultValue="+20 2 2520 1234" dir="ltr" />
            <TextField id="branch-address" label={t("branch.address")} defaultValue={t("branch.addressValue")} />
            <Button className="w-full" onClick={() => setSaved(true)}>{t("common.save")}</Button>
            {saved ? <p role="status" className="text-center text-xs text-success-foreground">{t("common.saved")}</p> : null}
          </CardContent>
        </Card>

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
                {outlets.map((outlet) => (
                  <TableRow key={outlet.id}>
                    <TableCell className="font-medium">{resolve(outlet.name)}</TableCell>
                    <TableCell dir="ltr" className="text-start">{outlet.code}</TableCell>
                    <TableCell>{resolve(outlet.type)}</TableCell>
                    <TableCell>{SEED_USERS.filter((u) => u.outlets.includes(outlet.id)).length}</TableCell>
                    <TableCell>
                      <Badge variant={outlet.active ? "success" : "secondary"}>
                        {outlet.active ? t("common.active") : t("common.inactive")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="outline" onClick={() => setOutlets((c) => c.map((o) => (o.id === outlet.id ? { ...o, active: !o.active } : o)))}>
                        {outlet.active ? t("common.deactivate") : t("common.activate")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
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
              <Label htmlFor="outlet-code">{t("branch.outletCode")}</Label>
              <Input id="outlet-code" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t("common.cancel")}</Button>
            </DialogClose>
            <Button onClick={addOutlet}>{t("common.add")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PreviewPage>
  );
}
