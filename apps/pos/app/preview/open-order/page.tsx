"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Check, ChevronLeft, Merge, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  IconButton,
  Separator,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  TooltipProvider,
} from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";
import type { PosTranslator } from "@/lib/use-pos-translation";

type TableStatus = "Available" | "Occupied" | "Reserved";

type TableInfo = {
  id: number;
  seats: number;
  status: TableStatus;
  total?: string;
  note?: string;
};

const TABLES: TableInfo[] = [
  { id: 1, seats: 2, status: "Available" },
  { id: 2, seats: 4, status: "Available" },
  { id: 3, seats: 4, status: "Occupied", total: "180.00" },
  { id: 4, seats: 6, status: "Occupied", total: "571.20" },
  { id: 5, seats: 2, status: "Reserved", note: "7:30 PM" },
  { id: 6, seats: 4, status: "Available" },
  { id: 7, seats: 4, status: "Occupied", total: "95.00" },
  { id: 8, seats: 2, status: "Available" },
  { id: 9, seats: 6, status: "Available" },
  { id: 10, seats: 4, status: "Reserved", note: "8:00 PM" },
  { id: 11, seats: 2, status: "Available" },
  { id: 12, seats: 4, status: "Occupied", total: "340.00" },
];

const STATUS_BADGE_VARIANT: Record<TableStatus, "success" | "warning" | "info"> = {
  Available: "success",
  Occupied: "warning",
  Reserved: "info",
};

const STATUS_LABEL_KEY: Record<TableStatus, string> = {
  Available: "table.available",
  Occupied: "table.occupied",
  Reserved: "table.reserved",
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function SelectSquare({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
        checked
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background"
      }`}
    >
      {checked && <Check className="size-3" strokeWidth={3} />}
    </span>
  );
}

function TableDetailFields({ table, t }: { table: TableInfo; t: PosTranslator }) {
  const isOccupied = table.status === "Occupied";
  return (
    <>
      <Row label={t("openOrder.field.orderNumber")} value={isOccupied ? "ORD-20260907-014" : "—"} />
      <Row label={t("openOrder.field.openedAt")} value={isOccupied ? "10:15 AM" : "—"} />
      <Row label={t("openOrder.field.channel")} value={isOccupied ? t("openOrder.value.dineIn") : "—"} />
      <Row label={t("openOrder.field.items")} value={isOccupied ? t("openOrder.value.lines", { count: 4 }) : "—"} />
      <Row
        label={t("openOrder.field.runningTotal")}
        value={isOccupied ? `EGP ${table.total}` : "—"}
      />
    </>
  );
}

function TableDetailActions({ table, t }: { table: TableInfo; t: PosTranslator }) {
  const isOccupied = table.status === "Occupied";
  return (
    <>
      <Button className="w-full" asChild>
        <Link href={isOccupied ? "/preview/check-payment" : `/preview/order?channel=dineIn&table=${table.id}`}>
          {isOccupied
            ? t("openOrder.action.openCheck")
            : t("openOrder.action.openNewOrder", { id: table.id })}
        </Link>
      </Button>
      <Button variant="outline" className="w-full" disabled={!isOccupied}>
        <ArrowLeftRight /> {t("openOrder.action.transferTable")}
      </Button>
      <Button variant="outline" className="w-full" disabled={!isOccupied}>
        <Merge /> {t("openOrder.action.mergeTable")}
      </Button>
      <Button variant="destructive" className="w-full" disabled={!isOccupied}>
        {t("openOrder.action.cancelOrder")}
      </Button>
    </>
  );
}

export default function OpenOrderPreview() {
  const { t } = usePosTranslation();
  const [selectedTable, setSelectedTable] = useState<TableInfo>(
    TABLES.find((t) => t.id === 4)!
  );
  const [mergeSelection, setMergeSelection] = useState<number[]>([]);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  function toggleMerge(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    setMergeSelection((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function selectTable(table: TableInfo) {
    setSelectedTable(table);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      setMobileDetailsOpen(true);
    }
  }

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.dineIn")} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link
          href="/preview"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" /> {t("common.backToNewOrder")}
        </Link>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-4">
            <div className="flex items-start justify-between gap-3 sm:items-center">
              <div>
                <h1 className="!text-lg !leading-normal font-semibold">{t("openOrder.title")}</h1>
                <p className="text-sm text-muted-foreground">{t("openOrder.subtitle")}</p>
              </div>

              {/* Phone-narrow: icon-only controls inline with the heading */}
              <TooltipProvider>
                <div className="flex shrink-0 items-center gap-2 sm:hidden">
                  <IconButton
                    label={t("openOrder.mergeSelectedTables")}
                    variant="default"
                    disabled={mergeSelection.length < 2}
                  >
                    <Merge />
                  </IconButton>
                  <IconButton
                    label={t("openOrder.clearSelection")}
                    disabled={mergeSelection.length === 0}
                    onClick={() => setMergeSelection([])}
                  >
                    <X />
                  </IconButton>
                </div>
              </TooltipProvider>

              {/* Tablet/desktop: full labeled buttons in the bordered bar */}
              <div className="hidden shrink-0 items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2 sm:flex">
                <Button size="sm" disabled={mergeSelection.length < 2}>
                  <Merge /> {t("openOrder.mergeTables")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={mergeSelection.length === 0}
                  onClick={() => setMergeSelection([])}
                >
                  {t("openOrder.clear")}
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {TABLES.map((table) => {
                const isChecked = mergeSelection.includes(table.id);
                const isOccupied = table.status === "Occupied";
                return (
                  <button
                    key={table.id}
                    onClick={() => selectTable(table)}
                    className={`min-w-0 rounded-xl border bg-card p-3.5 text-left shadow-xs transition-colors ${
                      selectedTable.id === table.id
                        ? "border-primary ring-1 ring-primary"
                        : "border-border/70 hover:border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        {t("openOrder.table", { id: table.id })}
                      </span>
                      <Badge variant={STATUS_BADGE_VARIANT[table.status]}>
                        {t(STATUS_LABEL_KEY[table.status])}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t("openOrder.seats", { count: table.seats })}
                    </p>
                    {isOccupied ? (
                      <p className="mt-2 text-xs font-semibold">
                        {t("openOrder.runningTotal", { total: table.total ?? "" })}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {t("openOrder.runningTotalEmpty")}
                      </p>
                    )}
                    <div className="mt-1 flex items-center justify-between">
                      {table.status === "Occupied" && (
                        <p className="flex items-center gap-1 text-xs font-semibold text-primary">
                          <ArrowLeftRight className="size-3" /> {t("openOrder.transferTableInline")}
                        </p>
                      )}
                      {table.status === "Reserved" && (
                        <p className="text-xs font-medium text-info-foreground">
                          {t("openOrder.reservedFor", { time: table.note ?? "" })}
                        </p>
                      )}
                      {table.status === "Available" && (
                        <p className="text-xs font-medium text-success-foreground">
                          {t("openOrder.tapToOpenOrder")}
                        </p>
                      )}
                      {isOccupied && (
                        <span
                          role="checkbox"
                          aria-checked={isChecked}
                          aria-label={t("openOrder.selectForMerge", { id: table.id })}
                          onClick={(e) => toggleMerge(table.id, e)}
                        >
                          <SelectSquare checked={isChecked} />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop/tablet: detail card inline beside the grid */}
          <div className="hidden min-w-0 lg:block">
            <Card>
              <CardHeader>
                <CardTitle>
                  {t("openOrder.detailTitle", {
                    id: selectedTable.id,
                    status: t(STATUS_LABEL_KEY[selectedTable.status]),
                  })}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Separator />
                <TableDetailFields table={selectedTable} t={t} />
                <Separator />
                <div className="space-y-2">
                  <TableDetailActions table={selectedTable} t={t} />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Phone/tablet-narrow: detail opens as a right-side sheet instead of stacking below the grid */}
      <Sheet open={mobileDetailsOpen} onOpenChange={setMobileDetailsOpen}>
        <SheetContent side="end" className="flex flex-col p-0">
          <SheetHeader className="border-b">
            <SheetTitle>
              {t("openOrder.detailTitle", {
                id: selectedTable.id,
                status: t(STATUS_LABEL_KEY[selectedTable.status]),
              })}
            </SheetTitle>
            <SheetDescription className="sr-only">
              {t("openOrder.sheetDescription")}
            </SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-3">
            <TableDetailFields table={selectedTable} t={t} />
          </SheetBody>
          <SheetFooter layout="stacked" className="border-t">
            <TableDetailActions table={selectedTable} t={t} />
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </main>
  );
}
