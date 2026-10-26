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
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { useLabel } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.2 Inventory master data. The company's stock items are owned  */
/* by Factory (ARCH-05): the same list for every branch, read-only     */
/* in POS. Demo data only.                                             */
/* ------------------------------------------------------------------ */

type Unit = "g" | "ml" | "pcs";
type Classification = "raw" | "finished";
type StockItem = { code: string; nameEn: string; nameAr: string; unit: Unit; type: Classification; active: boolean };

const STOCK_ITEMS: StockItem[] = [
  { code: "RM-0101", nameEn: "Basmati rice", nameAr: "أرز بسمتي", unit: "g", type: "raw", active: true },
  { code: "RM-0114", nameEn: "Chicken thigh, boneless", nameAr: "أوراك فراخ مخلية", unit: "g", type: "raw", active: true },
  { code: "RM-0122", nameEn: "Shrimp, peeled", nameAr: "جمبري مقشر", unit: "g", type: "raw", active: true },
  { code: "RM-0140", nameEn: "Ghee", nameAr: "سمن", unit: "g", type: "raw", active: true },
  { code: "RM-0155", nameEn: "Milk", nameAr: "لبن", unit: "ml", type: "raw", active: true },
  { code: "RM-0190", nameEn: "Saffron", nameAr: "زعفران", unit: "g", type: "raw", active: false },
  { code: "FP-0201", nameEn: "Biryani masala", nameAr: "بهارات برياني", unit: "g", type: "finished", active: true },
  { code: "FP-0215", nameEn: "Makhani sauce", nameAr: "صوص مخني", unit: "ml", type: "finished", active: true },
  { code: "FP-0230", nameEn: "Mineral water, small", nameAr: "مياه معدنية صغيرة", unit: "pcs", type: "finished", active: true },
];

const ALL = "all";

export default function StockItemsPreview() {
  const { t } = usePosTranslation();
  const label = useLabel();
  const [search, setSearch] = React.useState("");
  const [type, setType] = React.useState<string>(ALL);
  const [includeInactive, setIncludeInactive] = React.useState(false);

  const query = search.trim().toLowerCase();
  const rows = STOCK_ITEMS.filter(
    (item) =>
      (includeInactive || item.active) &&
      (type === ALL || item.type === type) &&
      (!query ||
        item.code.toLowerCase().includes(query) ||
        item.nameEn.toLowerCase().includes(query) ||
        item.nameAr.includes(search.trim())),
  );

  return (
    <PreviewPage
      appNameKey="nav.menu"
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/prices", label: t("menu.hub.prices") }}
      title={t("menu.stock.title")}
      subtitle={t("menu.stock.subtitle")}
      emptyIcon={Boxes}
      emptyTitle={t("menu.stock.emptyTitle")}
      emptyDesc={t("menu.stock.emptyDesc")}
    >
      <div role="note" className="mb-4 flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-info-foreground" />
        <p>{t("menu.stock.readOnly")}</p>
      </div>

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
                <SelectTrigger id="stock-type" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t("menu.stock.allTypes")}</SelectItem>
                  <SelectItem value="raw">{t("menu.stock.type.raw")}</SelectItem>
                  <SelectItem value="finished">{t("menu.stock.type.finished")}</SelectItem>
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
                {rows.map((item) => (
                  <TableRow key={item.code} className={cn(!item.active && "text-muted-foreground")}>
                    <TableCell dir="ltr" className="text-start font-mono text-xs">
                      {item.code}
                    </TableCell>
                    <TableCell className="font-medium">{label(item)}</TableCell>
                    <TableCell>{t(`menu.stock.unit.${item.unit}`)}</TableCell>
                    <TableCell>{t(`menu.stock.type.${item.type}`)}</TableCell>
                    <TableCell>
                      <Badge variant={item.active ? "success" : "secondary"}>
                        {item.active ? t("common.active") : t("common.inactive")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-muted-foreground">{t("menu.stock.count", { n: rows.length, total: STOCK_ITEMS.length })}</p>
        </CardContent>
      </Card>
    </PreviewPage>
  );
}
