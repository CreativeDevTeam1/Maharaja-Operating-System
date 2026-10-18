"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { Button, Card, CardContent, PermissionMatrix } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { addAudit, PERMISSIONS, PreviewPage, ROLE_IDS, SEED_ROLE_PERMISSIONS, type RoleId } from "../_parts";

const PROTECTED = ["admin.users", "admin.audit"];

type Matrix = Record<RoleId, string[]>;

function countChanges(saved: Matrix, draft: Matrix) {
  let count = 0;
  for (const role of ROLE_IDS) {
    const before = new Set(saved[role]);
    const after = new Set(draft[role]);
    count += [...after].filter((p) => !before.has(p)).length + [...before].filter((p) => !after.has(p)).length;
  }
  return count;
}

export default function RolesPreview() {
  const { t } = usePosTranslation();
  const [saved, setSaved] = React.useState<Matrix>(SEED_ROLE_PERMISSIONS);
  const [draft, setDraft] = React.useState<Matrix>(SEED_ROLE_PERMISSIONS);
  const [notice, setNotice] = React.useState(false);

  const roles = ROLE_IDS.map((id) => ({ id, name: t(`role.${id}`) }));
  const permissions = PERMISSIONS.map((p) => ({ code: p.code, name: t(p.key), group: t(p.group) }));
  const pending = countChanges(saved, draft);

  function onChange(roleId: string, code: string, checked: boolean) {
    const role = roleId as RoleId;
    // Managers can never lose these two, or nobody could fix a mistake.
    if (role === "manager" && !checked && PROTECTED.includes(code)) return setNotice(true);
    setNotice(false);
    setDraft((current) => ({
      ...current,
      [role]: checked ? [...new Set([...current[role], code])] : current[role].filter((c) => c !== code),
    }));
  }

  // One readable audit entry per ticked or unticked cell.
  function save() {
    for (const role of ROLE_IDS) {
      for (const p of PERMISSIONS) {
        const was = saved[role].includes(p.code);
        const now = draft[role].includes(p.code);
        if (was === now) continue;
        addAudit({
          event: now ? "audit.event.permissionGranted" : "audit.event.permissionRevoked",
          params: { role: `@role.${role}`, permission: `@${p.key}` },
          actor: "Mona Kamal",
          changes: [
            {
              field: "audit.field.access",
              before: now ? "@audit.value.notAllowed" : "@audit.value.allowed",
              after: now ? "@audit.value.allowed" : "@audit.value.notAllowed",
            },
          ],
        });
      }
    }
    setSaved(draft);
  }

  return (
    <PreviewPage
      title={t("roles.title")}
      subtitle={t("roles.subtitle")}
      emptyIcon={ShieldCheck}
      emptyTitle={t("roles.emptyTitle")}
      emptyDesc={t("roles.emptyDesc")}
      next={{ href: "/preview/admin/order-locked", label: t("admin.hub.locked") }}
    >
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
        <div
          role="status"
          className="sticky bottom-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-md"
        >
          <span className="text-sm font-medium">{t("roles.pending", { count: pending })}</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setDraft(saved)}>
              {t("roles.discard")}
            </Button>
            <Button onClick={save}>{t("common.save")}</Button>
          </div>
        </div>
      ) : null}
    </PreviewPage>
  );
}
