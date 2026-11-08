"use client";

import { Lock, Users } from "lucide-react";
import { cn } from "@maharaja/ui/lib/utils";
import { FLOOR, footprint, type DiningSection, type DiningTable, type TableStatus } from "@/lib/dining-api";
import type { PosTranslator } from "@/lib/use-pos-translation";

export const sectionName = (s: Pick<DiningSection, "nameEn" | "nameAr">, language: string) => (language === "ar" ? s.nameAr : s.nameEn);
export const tableTotal = (t: DiningTable) => t.checks.reduce((sum, c) => sum + c.total, 0);

export const STATUS_STYLE: Record<TableStatus, string> = {
  Free: "border-success/50 bg-success/10",
  Open: "border-warning/60 bg-warning/15",
  Printed: "border-info/60 bg-info/15",
};
export const STATUS_DOT: Record<TableStatus, string> = { Free: "bg-success", Open: "bg-warning", Printed: "bg-info" };

export function useMoney(language: string) {
  const f = new Intl.NumberFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-EG", { style: "currency", currency: "EGP" });
  return (n: number) => f.format(n);
}

/** Keeps a table inside the grid whatever was saved for it. */
const place = (t: DiningTable) => {
  const { w, h } = footprint(t.seats);
  const x = Math.min(Math.max(t.positionX, 0), FLOOR.cols - w);
  const y = Math.min(Math.max(t.positionY, 0), FLOOR.rows - h);
  return { gridColumn: `${x + 1} / span ${w}`, gridRow: `${y + 1} / span ${h}` };
};

/**
 * The room as it is: tables sit where they stand on the floor. The map is never mirrored in Arabic,
 * because the room does not change when the language does; only the labels on it are translated.
 */
export function FloorMap({
  tables,
  selectedId,
  pickable,
  onTap,
  t,
  language,
}: {
  tables: DiningTable[];
  selectedId?: string;
  /** Transfer mode: only these tables can be tapped; the rest are dimmed. */
  pickable?: (table: DiningTable) => boolean;
  onTap: (table: DiningTable) => void;
  t: PosTranslator;
  language: string;
}) {
  const money = useMoney(language);
  return (
    <div
      dir="ltr"
      style={{ gridTemplateColumns: `repeat(${FLOOR.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${FLOOR.rows}, minmax(0, 1fr))`, aspectRatio: `${FLOOR.cols} / ${FLOOR.rows}` }}
      className="relative grid w-full gap-1.5 rounded-xl border border-dashed border-border bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] [background-size:16px_16px] p-2 sm:gap-2 sm:p-3"
    >
      {tables.map((table) => {
        const disabled = pickable ? !pickable(table) : false;
        return (
          <button
            key={table.id}
            type="button"
            disabled={disabled}
            onClick={() => onTap(table)}
            style={place(table)}
            aria-label={t("tables.map.tableLabel", { number: table.number, seats: table.seats, status: t(`tables.status.${table.status}`) })}
            aria-pressed={selectedId === table.id}
            data-status={table.status}
            className={cn(
              "relative flex min-w-0 flex-col items-center justify-center gap-0.5 border-2 p-1 text-center transition-[border-color,box-shadow,opacity,transform] active:scale-[0.97]",
              table.seats <= 2 ? "rounded-full" : "rounded-xl",
              STATUS_STYLE[table.status],
              selectedId === table.id && "ring-2 ring-primary ring-offset-2 ring-offset-background",
              pickable && !disabled && "border-primary",
              disabled && "cursor-not-allowed opacity-35",
            )}
          >
            <span className="text-sm font-bold leading-none sm:text-base">{table.number}</span>
            <span className="hidden items-center gap-0.5 text-[10px] text-muted-foreground sm:flex">
              <Users className="size-3" /> {table.seats}
            </span>
            {table.status !== "Free" ? (
              <span className="hidden max-w-full truncate text-[11px] font-semibold md:block" dir={language === "ar" ? "rtl" : "ltr"}>{money(tableTotal(table))}</span>
            ) : null}
            {table.checks.length > 1 ? (
              <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {table.checks.length}
              </span>
            ) : null}
            {table.status === "Printed" ? <Lock className="absolute -top-1.5 -left-1.5 size-5 rounded-full border border-info bg-background p-0.5 text-info" /> : null}
          </button>
        );
      })}
    </div>
  );
}

export function Legend({ t }: { t: PosTranslator }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
      {(["Free", "Open", "Printed"] as const).map((s) => (
        <span key={s} className="flex items-center gap-1.5">
          <span className={cn("size-2.5 rounded-[3px]", STATUS_DOT[s])} /> {t(`tables.status.${s}`)}
        </span>
      ))}
      <span className="flex items-center gap-1.5">
        <Lock className="size-3" /> {t("tables.legend.locked")}
      </span>
    </div>
  );
}
