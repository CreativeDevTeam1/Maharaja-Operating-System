"use client";

import * as React from "react";
import type { Sku, SkuCreate, SkuUpdate } from "../domain/types";
import { SkuService } from "./sku-service";
import { ApiSkuRepository } from "../infrastructure/api-sku-repository";

const skuService = new SkuService(new ApiSkuRepository());

type SkusListState =
  | { status: "loading"; items: Sku[]; error: null }
  | { status: "ready"; items: Sku[]; error: null }
  | { status: "error"; items: Sku[]; error: string };

export function useSkusList({
  includeInactive,
  classification,
}: {
  includeInactive: boolean;
  classification: string | undefined;
}) {
  const [state, setState] = React.useState<SkusListState>({ status: "loading", items: [], error: null });
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;

    skuService
      .list({ includeInactive, classification })
      .then((items) => {
        if (cancelled) return;
        setState({ status: "ready", items, error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        const message = cause instanceof Error ? cause.message : "Failed to load SKUs";
        setState((current) => ({ status: "error", items: current.items, error: message }));
      });

    return () => {
      cancelled = true;
    };
  }, [includeInactive, classification, version]);

  const reload = React.useCallback(() => setVersion((current) => current + 1), []);

  const create = React.useCallback(async (data: SkuCreate) => {
    const created = await skuService.create(data);
    setState((current) => ({ ...current, items: [created, ...current.items] }));
    return created;
  }, []);

  const update = React.useCallback(async (id: string, data: SkuUpdate) => {
    const updated = await skuService.update(id, data);
    setState((current) => ({ ...current, items: current.items.map((s) => (s.id === id ? updated : s)) }));
    return updated;
  }, []);

  const setStatus = React.useCallback(async (id: string, isActive: boolean) => {
    const updated = await skuService.updateStatus(id, isActive);
    setState((current) => ({
      ...current,
      items: includeInactive || updated.isActive
        ? current.items.map((s) => (s.id === id ? updated : s))
        : current.items.filter((s) => s.id !== id),
    }));
    return updated;
  }, [includeInactive]);

  const activate = React.useCallback((id: string) => setStatus(id, true), [setStatus]);

  const deactivate = React.useCallback((id: string) => setStatus(id, false), [setStatus]);

  return {
    items: state.items,
    status: state.status,
    error: state.error,
    reload,
    create,
    update,
    activate,
    deactivate,
  };
}
