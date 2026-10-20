"use client";

import * as React from "react";
import { usePosTranslation } from "./use-pos-translation";
import { PERMISSIONS } from "./permissions";

/**
 * Turns an audit entry from the server (codes and plain names) into words.
 * The server never sends finished sentences, so the same entry reads in English and Arabic.
 */
export function useAuditText() {
  const { t } = usePosTranslation();

  const param = React.useCallback(
    (name: string, value: string) => {
      if (name === "role" || name === "from" || name === "to") return t(`role.${value}`);
      if (name === "permission") {
        const permission = PERMISSIONS.find((p) => p.code === value);
        return permission ? t(permission.key) : value;
      }
      if (name === "reason") return t(`approval.reason.${value}`);
      return value;
    },
    [t],
  );

  const actor = React.useCallback((value: string) => (value === "system" ? t("audit.actor.system") : value), [t]);

  const change = React.useCallback(
    (field: string, value: string) => {
      if (value === "—") return value;
      if (field === "role") return t(`role.${value}`);
      if (field === "access" || field === "orderStatus") return t(`audit.value.${value}`);
      if (field === "status") return t(`audit.value.${value}`);
      if (field === "reason") return t(`approval.reason.${value}`);
      return value;
    },
    [t],
  );

  const sentence = React.useCallback(
    (event: string, params: Record<string, string>) =>
      t(`audit.event.${event}`, Object.fromEntries(Object.entries(params).map(([k, v]) => [k, param(k, v)]))),
    [t, param],
  );

  return { sentence, actor, change };
}
