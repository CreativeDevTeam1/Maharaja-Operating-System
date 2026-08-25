"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import { Button, useLanguagePreference } from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { cn } from "@maharaja/ui/lib/utils";

export type DataTableScrollProps = {
  children: React.ReactNode;
  className?: string;
  /**
   * Render a thin border-top before the scroll region. Useful when the parent
   * card has a filter bar above the table and you want to visually separate them.
   */
  divider?: boolean;
  /** Explicit print title. Falls back to the nearest card's h2/h3 when omitted. */
  title?: string;
  /** One-line description of the active filters, shown under the title when printing. */
  filterSummary?: string;
  /** Totals line(s) rendered under the table when printing — e.g. a sum of amounts. */
  totals?: React.ReactNode;
  /**
   * Called right before the print dialog opens and again once it closes. Pages whose
   * table is paginated should use this to temporarily show every row (the print target
   * only ever contains what's currently in the DOM) and restore the page size after.
   */
  onBeforePrint?: () => void;
  onAfterPrint?: () => void;
};

/**
 * Factory compatibility wrapper around the Design System table viewport.
 *
 * The shared `<Table>` owns fixed height, keyboard scrolling, and overflow.
 * This wrapper only supplies card-divider composition; pair with
 * `TableActionHead` and `TableActionCell` for fixed-slot row actions.
 */
export function DataTableScroll({ children, className, divider }: DataTableScrollProps) {
export function DataTableScroll({
  children,
  className,
  divider,
  title,
  filterSummary,
  totals,
  onBeforePrint,
  onAfterPrint,
}: DataTableScrollProps) {
  const { language } = useLanguagePreference();
  const { user } = useSession();
  const printLabel = language === "ar" ? "طباعة الجدول" : "Print table";
  const printedByLabel = language === "ar" ? "طُبع بواسطة" : "Printed by";

  const printedAt = React.useMemo(() => new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo",
  }), [language]);

  function printTable(event: React.MouseEvent<HTMLButtonElement>) {
    const tableFrame = event.currentTarget.closest<HTMLElement>("[data-print-table]");
    if (!tableFrame) return;

    document.querySelectorAll("[data-print-table-target]").forEach((element) => {
      element.removeAttribute("data-print-table-target");
    });
    const fallbackTitle = tableFrame.closest("[data-slot='card'], [role='region']")?.querySelector("h2, h3")?.textContent?.trim();
    tableFrame.dataset.printTitle = title || fallbackTitle || printLabel;
    tableFrame.setAttribute("data-print-table-target", "");
    document.body.classList.add("printing-data-table");

    const cleanup = () => {
      document.body.classList.remove("printing-data-table");
      tableFrame.removeAttribute("data-print-table-target");
      window.removeEventListener("afterprint", cleanup);
      onAfterPrint?.();
    };
    window.addEventListener("afterprint", cleanup, { once: true });
    onBeforePrint?.();
    try {
      window.print();
    } catch {
      cleanup();
    }
  }

export function DataTableScroll({
  children,
  className,
  divider,
  title,
  filterSummary,
  totals,
  onBeforePrint,
  onAfterPrint,
}: DataTableScrollProps) {
  const { language } = useLanguagePreference();
  const { user } = useSession();
  const printLabel = language === "ar" ? "طباعة الجدول" : "Print table";
  const printedByLabel = language === "ar" ? "طُبع بواسطة" : "Printed by";

  const printedAt = React.useMemo(() => new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo",
  }), [language]);

  function printTable(event: React.MouseEvent<HTMLButtonElement>) {
    const tableFrame = event.currentTarget.closest<HTMLElement>("[data-print-table]");
    if (!tableFrame) return;

    document.querySelectorAll("[data-print-table-target]").forEach((element) => {
      element.removeAttribute("data-print-table-target");
    });
    const fallbackTitle = tableFrame.closest("[data-slot='card'], [role='region']")?.querySelector("h2, h3")?.textContent?.trim();
    tableFrame.dataset.printTitle = title || fallbackTitle || printLabel;
    tableFrame.setAttribute("data-print-table-target", "");
    document.body.classList.add("printing-data-table");

    const cleanup = () => {
      document.body.classList.remove("printing-data-table");
      tableFrame.removeAttribute("data-print-table-target");
      window.removeEventListener("afterprint", cleanup);
      onAfterPrint?.();
    };
    window.addEventListener("afterprint", cleanup, { once: true });
    onBeforePrint?.();
    try {
      window.print();
    } catch {
      cleanup();
    }
  }

  return (
    <div data-slot="data-table-frame" className={cn("min-w-0 max-w-full", divider && "border-t border-border", className)}>
    <div data-slot="data-table-frame" data-print-table="" className={cn("min-w-0 max-w-full", divider && "border-t border-border", className)}>
      <div data-print-table-toolbar="" className="flex justify-end border-b border-border px-3 py-2 print:hidden">
        <Button type="button" variant="outline" size="sm" onClick={printTable}>
          <Printer aria-hidden="true" className="size-3.5" />
          {printLabel}
        </Button>
      </div>
      <div data-print-header="" className="hidden">
        <p data-print-header-meta="">Maharaja Factory OS · {printedByLabel} {user?.name ?? "—"} · {printedAt.format(new Date())}</p>
        {filterSummary ? <p data-print-header-filters="">{filterSummary}</p> : null}
      </div>
    <div data-slot="data-table-frame" data-print-table="" className={cn("min-w-0 max-w-full", divider && "border-t border-border", className)}>
      <div data-print-table-toolbar="" className="flex justify-end border-b border-border px-3 py-2 print:hidden">
        <Button type="button" variant="outline" size="sm" onClick={printTable}>
          <Printer aria-hidden="true" className="size-3.5" />
          {printLabel}
        </Button>
      </div>
      <div data-print-header="" className="hidden">
        <p data-print-header-meta="">Maharaja Factory OS · {printedByLabel} {user?.name ?? "—"} · {printedAt.format(new Date())}</p>
        {filterSummary ? <p data-print-header-filters="">{filterSummary}</p> : null}
      </div>
      {children}
      {totals ? <div data-print-totals="" className="hidden">{totals}</div> : null}
    </div>
  );
}
