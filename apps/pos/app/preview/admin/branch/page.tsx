"use client";

import * as React from "react";
import { Store } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, notify } from "@maharaja/ui";
import { can } from "@/lib/auth";
import { branchApi, type Branch } from "@/lib/branch-api";
import { Can } from "@/lib/guards";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";

const FIELDS = [
  { key: "name", label: "branch.name" },
  { key: "taxNumber", label: "branch.taxNumber", ltr: true },
  { key: "phone", label: "branch.phone", ltr: true },
  { key: "address", label: "branch.address" },
] as const;

function ProfileCard({ branch, onSaved }: { branch: Branch; onSaved: (branch: Branch) => void }) {
  const { t } = usePosTranslation();
  const [draft, setDraft] = React.useState(branch);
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
    <Card className="max-w-xl">
      <CardHeader><CardTitle>{t("branch.profile")}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {FIELDS.map((field) => (
          <div key={field.key} className="space-y-1.5">
            <Label htmlFor={`branch-${field.key}`}>{t(field.label)}</Label>
            <Input
              id={`branch-${field.key}`}
              dir={"ltr" in field ? "ltr" : undefined}
              value={draft[field.key]}
              onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
            />
          </div>
        ))}
        <Can check={can("admin.branch")}>
          <Button className="w-full" loading={busy} onClick={save}>{t("common.save")}</Button>
        </Can>
      </CardContent>
    </Card>
  );
}

export default function BranchPage() {
  const { t } = usePosTranslation();
  const branch = useBranchQuery(branchApi.getBranch);

  return (
    <AdminPage
      title={t("branch.title")}
      subtitle={t("branch.subtitle")}
      query={branch}
      permission={can("admin.branch")}
      back={{ href: "/preview/admin", label: t("common.backToAdmin") }}
      next={{ href: "/preview/admin/users", label: t("admin.hub.users") }}
      appName={t("nav.admin")}
    >
      <QueryView query={branch} emptyTitle={t("branch.emptyTitle")} emptyDesc={t("branch.emptyDesc")} emptyIcon={Store} isEmpty={(value) => value === null}>
        {(profile) => profile ? <ProfileCard branch={profile} onSaved={branch.setData} /> : null}
      </QueryView>
    </AdminPage>
  );
}
