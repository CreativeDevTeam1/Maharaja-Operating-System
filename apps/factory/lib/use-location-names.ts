"use client";

import * as React from "react";
import type { LocationResponse } from "@maharaja/api/factory";
import { locationsApi } from "./api";

/**
 * Loads all locations once and returns a `resolve(id)` helper that maps a
 * location id to a friendly "CODE - Name" label. Falls back to the raw id (or a
 * dash) when the location is unknown or still loading. Use anywhere a branch /
 * location id would otherwise be shown as a GUID.
 */
export function useLocationNames() {
  const [names, setNames] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    let active = true;
    locationsApi
      .list()
      .then((locations: LocationResponse[]) => {
        if (!active) return;
        setNames(Object.fromEntries(locations.map((l) => [l.id, `${l.code} - ${l.nameEn}`])));
      })
      .catch(() => {
        /* leave names empty — resolve() falls back to the raw id */
      });
    return () => {
      active = false;
    };
  }, []);

  const resolve = React.useCallback(
    (id: string | null | undefined) => (id ? names[id] ?? id : "—"),
    [names],
  );

  return { resolve };
}
