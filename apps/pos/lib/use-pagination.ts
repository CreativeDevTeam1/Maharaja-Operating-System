"use client";

import * as React from "react";

/**
 * Splits `items` into pages of `pageSize` for a table; spread `pagination` into `<DataTablePagination>`.
 * Goes back to page 1 when the number of rows changes (a filter or search), and never points past the last page.
 */
export function usePagination<T>(items: T[], pageSize = 10) {
  const [page, setPage] = React.useState(1);
  const [count, setCount] = React.useState(items.length);
  if (count !== items.length) {
    setCount(items.length);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, totalPages);
  return {
    pageItems: items.slice((current - 1) * pageSize, current * pageSize),
    pagination: { page: current, totalPages, totalItems: items.length, pageSize, onPageChange: setPage },
  };
}
