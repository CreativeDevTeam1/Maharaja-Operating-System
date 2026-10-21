"use client";

import * as React from "react";
import { usePosTranslation } from "./use-pos-translation";

/**
 * Turns an audit entry from the server (codes and plain names) into words.
 * The server never sends finished sentences, so the same entry reads in English and Arabic.
 */
export function useAuditText() {
  const { t } = usePosTranslation();

  /** The catalogue wording for `key`, or the raw server value when we have none yet. */
  const word = React.useCallback((key: string, fallback: string) => (t(key) === key ? fallback : t(key)), [t]);

  const param = React.useCallback(
    (name: string, value: string) => {
      if (name === "entity") return word(`audit.entity.${value}`, value);
      if (name === "operation") return word(`audit.op.${value}`, value);
      if (name === "action") return word(`locked.action.${value}`, value);
      if (name === "reason") return word(`approval.reason.${value}`, value);
      return value;
    },
    [word],
  );

  const actor = React.useCallback((value: string) => (value === "system" ? t("audit.actor.system") : value), [t]);
  const fieldLabel = React.useCallback((field: string) => word(`audit.field.${field}`, field), [word]);

  const change = React.useCallback(
    (field: string, value: string) => {
      if (value === "—") return value;
      if (field === "IsActive") return t(value.toLowerCase() === "true" ? "audit.value.active" : "audit.value.inactive");
      if (field === "Action") return param("action", value);
      if (field === "Reason") return param("reason", value);
      return value;
    },
    [t, param],
  );

  const sentence = React.useCallback(
    (event: string, params: Record<string, string>) =>
      t(`audit.event.${event}`, Object.fromEntries(Object.entries(params).map(([k, v]) => [k, param(k, v)]))),
    [t, param],
  );

  return { sentence, actor, change, fieldLabel };
}
