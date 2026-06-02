"use client";

import * as React from "react";
import type { Supplier, SupplierCreate, SupplierUpdate } from "../domain/types";
import { SupplierService } from "./supplier-service";
import { ApiSupplierRepository } from "../infrastructure/api-supplier-repository";

const supplierService = new SupplierService(new ApiSupplierRepository());

type SuppliersListState =
  | { status: "loading"; items: Supplier[]; error: null }
  | { status: "ready"; items: Supplier[]; error: null }
  | { status: "error"; items: Supplier[]; error: string };

export function useSuppliersList({ includeInactive }: { includeInactive: boolean }) {
  const [state, setState] = React.useState<SuppliersListState>({ status: "loading", items: [], error: null });
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;

    supplierService
      .list({ includeInactive })
      .then((items) => {
        if (cancelled) return;
        setState({ status: "ready", items, error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        const message = cause instanceof Error ? cause.message : "Failed to load suppliers";
        setState((current) => ({ status: "error", items: current.items, error: message }));
      });

    return () => {
      cancelled = true;
    };
  }, [includeInactive, version]);

  const reload = React.useCallback(() => setVersion((current) => current + 1), []);

  const create = React.useCallback(async (data: SupplierCreate) => {
    const created = await supplierService.create(data);
    setState((current) => ({ ...current, items: [created, ...current.items] }));
    return created;
  }, []);

  const update = React.useCallback(async (id: string, data: SupplierUpdate) => {
    const updated = await supplierService.update(id, data);
    setState((current) => ({ ...current, items: current.items.map((s) => (s.id === id ? updated : s)) }));
    return updated;
  }, []);

  const setStatus = React.useCallback(async (id: string, isActive: boolean) => {
    const updated = await supplierService.updateStatus(id, isActive);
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
