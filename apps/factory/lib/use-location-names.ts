"use client";

import * as React from "react";
import type { LocationResponse } from "@maharaja/api/factory";
import { locationsApi } from "./api";
import { localizedCodeLabel, localizedName } from "./localized-name";
import { useFactoryTranslation } from "./use-factory-translation";

/**
 * Loads all locations once and returns resolvers that map a location id to a
 * friendly label in the active language. Falls back to the raw id (or a dash)
 * when the location is unknown or still loading. Use anywhere a branch /
 * location id would otherwise be shown as a GUID.
 *
 * `resolve` gives `"CODE - Name"` for pickers and reference columns;
 * `resolveName` gives the bare name, for a column that already reads as a place
 * (a kitchen, a destination) and would only be made noisier by the code.
 */
export function useLocationNames() {
  const { language } = useFactoryTranslation();
  const [locations, setLocations] = React.useState<LocationResponse[]>([]);

  React.useEffect(() => {
    let active = true;
    locationsApi
      .list()
      .then((rows: LocationResponse[]) => {
        if (active) setLocations(rows);
      })
      .catch(() => {
        /* leave the list empty — resolve() falls back to the raw id */
      });
    return () => {
      active = false;
    };
  }, []);

  const byId = React.useMemo(
    () => new Map(locations.map((location) => [location.id, location])),
    [locations],
  );

  const resolve = React.useCallback(
    (id: string | null | undefined) => {
      if (!id) return "—";
      const location = byId.get(id);
      return location ? localizedCodeLabel(location, language) : id;
    },
    [byId, language],
  );

  const resolveName = React.useCallback(
    (id: string | null | undefined) => {
      if (!id) return "—";
      const location = byId.get(id);
      return location ? localizedName(location, language) : id;
    },
    [byId, language],
  );

  return { resolve, resolveName };
}
