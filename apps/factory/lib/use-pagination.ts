"use client";

import * as React from "react";

export const PAGE_SIZE = 10;

/**
 * Client-side pagination over an already-filtered array.
 *
 * Resets to page 1 whenever `items` is a new array reference (i.e. whenever
 * the upstream useMemo recomputes because a filter changed).
 */
export function usePagination<T>(items: T[], pageSize = PAGE_SIZE) {
  const [page, setPage] = React.useState(1);
  const [prevItems, setPrevItems] = React.useState(items);

  // Derived-state reset: if items is a new reference (filter changed), jump back to page 1.
  if (prevItems !== items) {
    setPrevItems(items);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    page: safePage,
    setPage,
    totalPages,
    totalItems: items.length,
    pageItems: items.slice(start, start + pageSize),
    pageSize,
  };
}
