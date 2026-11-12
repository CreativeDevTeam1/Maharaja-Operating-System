"use client";

import * as React from "react";
import { Boxes, Info, Search } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  DataTablePagination,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { can } from "@/lib/auth";
import { menuApi, type StockClassification, type StockItem } from "@/lib/menu-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { AdminPage, QueryView, useBranchQuery } from "@/app/admin/admin-query";
import { usePagination } from "@/lib/use-pagination";
import { useLabel } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.2 Inventory master data. The company's stock items are owned  */
/* by Factory (ARCH-05): the same list for every branch, read-only     */
/* in POS. Reads /api/pos/stock-items.                                 */
/* ------------------------------------------------------------------ */

const CLASSIFICATIONS: StockClassification[] = ["Raw", "Prepared", "Finished", "Consumable", "Both"];
const ALL = "all";

function StockTable({ items }: { items: StockItem[] }) {
  const { t } = usePosTranslation();
  const label = useLabel();
  const [search, setSearch] = React.useState("");
  const [type, setType] = React.useState<string>(ALL);
  const [includeInactive, setIncludeInactive] = React.useState(false);

  // ponytail: filtered in the browser; switch to the server's ?search= if the SKU list grows past a few thousand
  const query = search.trim().toLowerCase();
  const rows = items.filter(
    (item) =>
      (includeInactive || item.isActive) &&
      (type === ALL || item.classification === type) &&
      (!query ||
        item.code.toLowerCase().includes(query) ||
        item.nameEn.toLowerCase().includes(query) ||
        item.nameAr.includes(search.trim())),
  );
  const { pageItems, pagination } = usePagination(rows);

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1 space-y-1.5">
            <Label htmlFor="stock-search">{t("menu.stock.search")}</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="stock-search"
                value={search}
                placeholder={t("menu.stock.searchPlaceholder")}
                className={cn("ps-9", touch.comfortable)}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="w-48 space-y-1.5">
            <Label htmlFor="stock-type">{t("menu.stock.type")}</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="stock-type" className={touch.comfortable}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("menu.stock.allTypes")}</SelectItem>
                {CLASSIFICATIONS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {t(`menu.stock.type.${c.toLowerCase()}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex h-12 items-center gap-2">
            <Switch id="stock-inactive" checked={includeInactive} onCheckedChange={setIncludeInactive} />
            <Label htmlFor="stock-inactive">{t("menu.stock.includeInactive")}</Label>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center">
            <p className="text-sm font-medium">{t("menu.stock.noMatchTitle")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("menu.stock.noMatchDesc")}</p>
          </div>
        ) : (
          <>
            <Table layout="content">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("menu.stock.code")}</TableHead>
                  <TableHead>{t("menu.stock.name")}</TableHead>
                  <TableHead>{t("menu.stock.unit")}</TableHead>
                  <TableHead>{t("menu.stock.type")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.map((item) => (
                  <TableRow key={item.id} className={cn(!item.isActive && "text-muted-foreground")}>
                    <TableCell dir="ltr" className="text-start font-mono text-xs">
                      {item.code}
                    </TableCell>
                    <TableCell className="font-medium">{label(item)}</TableCell>
                    <TableCell>
                      {label({
                        nameEn: item.unitNameEn,
                        nameAr: item.unitNameAr,
                      })}{" "}
                      <span dir="ltr" className="text-muted-foreground">
                        ({item.unitCode})
                      </span>
                    </TableCell>
                    <TableCell>{t(`menu.stock.type.${item.classification.toLowerCase()}`)}</TableCell>
                    <TableCell>
                      <Badge variant={item.isActive ? "success" : "secondary"}>
                        {item.isActive ? t("common.active") : t("common.inactive")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <DataTablePagination {...pagination} />
          </>
        )}
        <p className="text-xs text-muted-foreground">{t("menu.stock.count", { n: rows.length, total: items.length })}</p>
      </CardContent>
    </Card>
  );
}

export default function StockItemsPage() {
  const { t } = usePosTranslation();
  const items = useBranchQuery(menuApi.listStockItems);

  return (
    <AdminPage
      title={t("menu.stock.title")}
      subtitle={t("menu.stock.subtitle")}
      permission={can("menu.read")}
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/prices", label: t("menu.hub.prices") }}
      appName={t("nav.menu")}
      width="max-w-6xl"
    >
      <div role="note" className="mb-4 flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-info-foreground" />
        <p>{t("menu.stock.readOnly")}</p>
      </div>
      <QueryView query={items} emptyIcon={Boxes} emptyTitle={t("menu.stock.emptyTitle")} emptyDesc={t("menu.stock.emptyDesc")}>
        {(list) => <StockTable items={list} />}
      </QueryView>
    </AdminPage>
  );
}
