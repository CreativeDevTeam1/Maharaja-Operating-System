"use client";

import { TriangleAlert } from "lucide-react";
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@maharaja/ui";
import { ApiError } from "@maharaja/api/errors";
import type { Shortage } from "@/lib/stock-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useSkuQty } from "../menu/ingredients-tab";

/* ------------------------------------------------------------------ */
/* POS-9.2 The server refuses a send when the stock isn't enough, and */
/* sends nothing of it: NOT_ENOUGH_STOCK with the short items in      */
/* `details.shortages`. The order stays on the screen to change.      */
/* ------------------------------------------------------------------ */

/** The short items when `error` is the stock refusal; null for any other error. */
export function stockShortages(error: unknown): Shortage[] | null {
  if (!(error instanceof ApiError) || error.code !== "NOT_ENOUGH_STOCK") return null;
  const list = (error.details as { shortages?: Shortage[] } | undefined)?.shortages;
  return Array.isArray(list) ? list : [];
}

export function StockRefusedDialog({ shortages, onClose }: { shortages: Shortage[] | null; onClose: () => void }) {
  const { t, language } = usePosTranslation();
  const qty = useSkuQty();
  return (
    <Dialog open={shortages !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleAlert className="size-5 text-destructive" aria-hidden /> {t("stock.send.refusedTitle")}
          </DialogTitle>
          <DialogDescription>{t("stock.send.refusedDesc")}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {(shortages ?? []).map((s) => (
            <li key={s.skuId} className="rounded-xl border border-destructive/30 bg-destructive/[0.04] p-3 text-sm">
              <p className="font-semibold">{language === "ar" ? s.nameAr : s.nameEn}</p>
              <p className="text-muted-foreground">{t("stock.send.needAvailable", { need: qty(s.needed, s), available: qty(s.available, s) })}</p>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose asChild>
            <Button className={touch.comfortable}>{t("common.close")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
