"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { Button, Card, CardContent, notify, PermissionMatrix } from "@maharaja/ui";
import { can } from "@/lib/auth";
import { branchApi, type RoleId, type RoleMatrix } from "@/lib/branch-api";
import { MANAGER_PROTECTED, PERMISSIONS, ROLE_IDS } from "@/lib/permissions";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";

type Matrix = Record<RoleId, string[]>;

function changedRoles(saved: Matrix, draft: Matrix) {
  return ROLE_IDS.filter((role) => saved[role].length !== draft[role].length || saved[role].some((c) => !draft[role].includes(c)));
}

function countChanges(saved: Matrix, draft: Matrix) {
  let count = 0;
  for (const role of ROLE_IDS) {
    const before = new Set(saved[role]);
    const after = new Set(draft[role]);
    count += [...after].filter((p) => !before.has(p)).length + [...before].filter((p) => !after.has(p)).length;
  }
  return count;
}

function RoleEditor({ data, onSaved }: { data: RoleMatrix; onSaved: (matrix: RoleMatrix) => void }) {
  const { t } = usePosTranslation();
  const [draft, setDraft] = React.useState<Matrix>(data.roles as Matrix);
  const [notice, setNotice] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const saved = data.roles as Matrix;

  const roles = ROLE_IDS.map((id) => ({ id, name: t(`role.${id}`) }));
  const permissions = PERMISSIONS.filter((p) => data.permissions.includes(p.code)).map((p) => ({ code: p.code, name: t(p.key), group: t(p.group) }));
  const pending = countChanges(saved, draft);

  function onChange(roleId: string, code: string, checked: boolean) {
    const role = roleId as RoleId;
    // Managers can never lose these two, or nobody could fix a mistake.
    if (role === "manager" && !checked && MANAGER_PROTECTED.includes(code)) return setNotice(true);
    setNotice(false);
    setDraft((current) => ({
      ...current,
      [role]: checked ? [...new Set([...current[role], code])] : current[role].filter((c) => c !== code),
    }));
  }

  async function save() {
    setBusy(true);
    let latest = saved;
    for (const role of changedRoles(saved, draft)) {
      const result = await attempt(() => branchApi.saveRole(role, draft[role]));
      if (!result.ok) break;
      latest = { ...latest, [role]: draft[role] };
    }
    setBusy(false);
    if (latest !== saved) onSaved({ ...data, roles: latest });
    if (changedRoles(latest, draft).length === 0) notify.success(t("common.saved"));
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
      permission={can("admin.users")}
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
        isEmpty={(data) => data.permissions.length === 0}
      >
        {(data) => <RoleEditor data={data} onSaved={query.setData} />}
      </QueryView>
    </AdminPage>
  );
}
