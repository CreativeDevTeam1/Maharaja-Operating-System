"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { Button, Card, CardContent, notify, PermissionMatrix } from "@maharaja/ui";
import { can } from "@/lib/auth";
import { branchApi, type RoleMatrix } from "@/lib/branch-api";
import { ADMIN_PROTECTED } from "@/lib/permissions";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";

type Matrix = Record<string, string[]>;

function changedRoles(ids: string[], saved: Matrix, draft: Matrix) {
  return ids.filter((role) => saved[role].length !== draft[role].length || saved[role].some((c) => !draft[role].includes(c)));
}

function countChanges(ids: string[], saved: Matrix, draft: Matrix) {
  let count = 0;
  for (const role of ids) {
    const before = new Set(saved[role]);
    const after = new Set(draft[role]);
    count += [...after].filter((p) => !before.has(p)).length + [...before].filter((p) => !after.has(p)).length;
  }
  return count;
}

function RoleEditor({ data, onSaved }: { data: RoleMatrix; onSaved: (matrix: RoleMatrix) => void }) {
  const { t } = usePosTranslation();
  const [draft, setDraft] = React.useState<Matrix>(data.grants);
  const [notice, setNotice] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const saved = data.grants;
  const ids = data.roles.map((r) => r.id);
  // the server's English name is the fallback for anything the catalogues don't know yet
  const label = (key: string, fallback: string) => (t(key) === key ? fallback : t(key));

  const roles = data.roles.map((r) => ({ id: r.id, name: label(`role.${r.name}`, r.name) }));
  const permissions = data.permissions.map((p) => ({ code: p.code, name: label(`roles.perm.${p.code}`, p.name), group: t("roles.group.pos") }));
  const pending = countChanges(ids, saved, draft);

  function onChange(role: string, code: string, checked: boolean) {
    // The POS admin role can never lose these, or nobody could fix a mistake.
    if (data.roles.find((r) => r.id === role)?.name === "PosAdmin" && !checked && ADMIN_PROTECTED.includes(code)) return setNotice(true);
    setNotice(false);
    setDraft((current) => ({
      ...current,
      [role]: checked ? [...new Set([...current[role], code])] : current[role].filter((c) => c !== code),
    }));
  }

  async function save() {
    setBusy(true);
    let latest = saved;
    for (const role of changedRoles(ids, saved, draft)) {
      const result = await attempt(() => branchApi.saveRole(role, draft[role]));
      if (!result.ok) break;
      latest = { ...latest, [role]: draft[role] };
    }
    setBusy(false);
    if (latest !== saved) onSaved({ ...data, grants: latest });
    if (changedRoles(ids, latest, draft).length === 0) notify.success(t("common.saved"));
  }

  return (
    <>
      <Card>
        <CardContent>
          <PermissionMatrix
            roles={roles}
            permissions={permissions}
            value={draft}
            onPermissionChange={onChange}
            getCheckboxLabel={(role, permission) => t("roles.toggle", { role: role.name, permission: permission.name })}
            permissionColumnLabel={t("roles.action")}
            emptyLabel={t("roles.emptyMatrix")}
            scrollLabel={t("roles.scroll")}
            showCodes={false}
          />
        </CardContent>
      </Card>

      {notice ? <p role="status" className="mt-3 text-xs text-muted-foreground">{t("roles.protected")}</p> : null}
      {pending > 0 ? (
        <div role="status" className="sticky bottom-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-md">
          <span className="text-sm font-medium">{t("roles.pending", { count: pending })}</span>
          <div className="flex gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setDraft(saved)}>
              {t("roles.discard")}
            </Button>
            <Button loading={busy} onClick={save}>
              {t("common.save")}
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default function RolesPage() {
  const { t } = usePosTranslation();
  const query = useBranchQuery(branchApi.getRoles);

  return (
    <AdminPage
      title={t("roles.title")}
      subtitle={t("roles.subtitle")}
      query={query}
      permission={can("admin.roles")}
      back={{ href: "/preview/admin", label: t("common.backToAdmin") }}
      next={{ href: "/preview/admin/order-locked", label: t("admin.hub.locked") }}
      appName={t("nav.admin")}
      width="max-w-6xl"
    >
      <QueryView
        query={query}
        emptyTitle={t("roles.emptyTitle")}
        emptyDesc={t("roles.emptyDesc")}
        emptyIcon={ShieldCheck}
        isEmpty={(data) => !data || data.permissions.length === 0}
      >
        {(data) => (data ? <RoleEditor data={data} onSaved={query.setData} /> : null)}
      </QueryView>
    </AdminPage>
  );
}
