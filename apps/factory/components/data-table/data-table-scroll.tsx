"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import { Button, useLanguagePreference } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

export type DataTableScrollProps = {
  children: React.ReactNode;
  className?: string;
  /**
   * Render a thin border-top before the scroll region. Useful when the parent
   * card has a filter bar above the table and you want to visually separate them.
   */
  divider?: boolean;
};

/**
 * Factory compatibility wrapper around the Design System table viewport.
 *
 * The shared `<Table>` owns fixed height, keyboard scrolling, and overflow.
 * This wrapper only supplies card-divider composition; pair with
 * `TableActionHead` and `TableActionCell` for fixed-slot row actions.
 */
export function DataTableScroll({ children, className, divider }: DataTableScrollProps) {
  const { language } = useLanguagePreference();
  const printLabel = language === "ar" ? "طباعة الجدول" : "Print table";

  function printTable(event: React.MouseEvent<HTMLButtonElement>) {
    const tableFrame = event.currentTarget.closest<HTMLElement>("[data-print-table]");
    if (!tableFrame) return;

    document.querySelectorAll("[data-print-table-target]").forEach((element) => {
      element.removeAttribute("data-print-table-target");
    });
    const title = tableFrame.closest("[data-slot='card'], [role='region']")?.querySelector("h2, h3")?.textContent?.trim() || printLabel;
    tableFrame.dataset.printTitle = title;
    tableFrame.setAttribute("data-print-table-target", "");
    document.body.classList.add("printing-data-table");

    const cleanup = () => {
      document.body.classList.remove("printing-data-table");
      tableFrame.removeAttribute("data-print-table-target");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup, { once: true });
    try {
      window.print();
    } catch {
      cleanup();
    }
  }

  return (
    <div data-slot="data-table-frame" data-print-table="" className={cn("min-w-0 max-w-full", divider && "border-t border-border", className)}>
      <div data-print-table-toolbar="" className="flex justify-end border-b border-border px-3 py-2 print:hidden">
        <Button type="button" variant="outline" size="sm" onClick={printTable}>
          <Printer aria-hidden="true" className="size-3.5" />
          {printLabel}
        </Button>
      </div>
      {children}
    </div>
  );
}
