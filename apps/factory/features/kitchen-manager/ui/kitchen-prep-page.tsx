"use client";

import { useEffect, useState } from "react";
import { Scale, Scissors } from "lucide-react";
import type {
  CurrentStockResponse,
  LocationResponse,
  PrepLossResponse,
  StockBatchResponse,
} from "@maharaja/api/factory";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import {
  DataTableScroll,
  FieldBlock,
  FormGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableEmptyRow,
} from "@/components";
import { formatGrams, formatMoney, formatNumber, useFactoryTranslation } from "@/lib";
import { inventoryApi, kitchenStockApi, locationsApi } from "@/lib/api";

type PageState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; error: string };

/** Rate a batch would carry once the trimmed weight is all it has left to hold its value. */
function projectedRate(batch: StockBatchResponse, weightOutG: number) {
  return (batch.remainingQtyG * batch.unitPricePerG) / weightOutG;
}

/**
 * Why the entered weight cannot be recorded, or null when it can. Both the message and the
 * button's disabled state read this, so a blocked Record button always has a stated reason —
 * these are the same two rules the domain enforces, said before the request rather than after.
 */
function prepRejection(batch: StockBatchResponse, entered: string) {
  if (entered.trim() === "") return "empty" as const;
  const weightOutG = Number(entered);
  if (!Number.isFinite(weightOutG) || weightOutG <= 0) return "not-positive" as const;
  if (weightOutG >= batch.remainingQtyG) return "not-less" as const;
  return null;
}

export function KitchenPrepPage() {
  const { t, language } = useFactoryTranslation();
  const { user } = useSession();
  const myKitchenLocationId = user?.role === "kitchen_manager" ? user.kitchenLocationId ?? null : null;

  const [state, setState] = useState<PageState>({ status: "loading" });
  const [locations, setLocations] = useState<LocationResponse[]>([]);
  const [locationId, setLocationId] = useState("");
  const [stock, setStock] = useState<CurrentStockResponse[]>([]);
  const [skuId, setSkuId] = useState("");
  const [batches, setBatches] = useState<StockBatchResponse[]>([]);
  const [weightOut, setWeightOut] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [result, setResult] = useState<PrepLossResponse | null>(null);
  /** Bumped after recording so the batch list refetches with the new rate. */
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const all = await locationsApi.list({ type: "Kitchen", isActive: true });
        const scoped = myKitchenLocationId ? all.filter((loc) => loc.id === myKitchenLocationId) : all;
        if (!active) return;
        setLocations(scoped);
        setLocationId(scoped[0]?.id ?? "");
        setState({ status: "ready" });
      } catch (cause) {
        if (!active) return;
        setState({ status: "error", error: cause instanceof Error ? cause.message : "Failed to load kitchens." });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [myKitchenLocationId]);

  useEffect(() => {
    if (!locationId) return;
    let active = true;
    void inventoryApi
      .currentStock({ locationId })
      .then((rows) => {
        if (!active) return;
        setStock(rows.filter((row) => row.locationId === locationId && row.quantityG > 0));
        setSkuId("");
        setBatches([]);
      })
      .catch(() => {
        if (active) setStock([]);
      });
    return () => {
      active = false;
    };
  }, [locationId]);

  useEffect(() => {
    if (!skuId || !locationId) return;
    let active = true;
    void inventoryApi
      .batches({ skuId, locationId })
      .then((rows) => {
        if (!active) return;
        setBatches(rows);
        setWeightOut({});
      })
      .catch(() => {
        if (active) setBatches([]);
      });
    return () => {
      active = false;
    };
  }, [locationId, skuId, reloadKey]);

  async function recordPrep(batch: StockBatchResponse) {
    const entered = Number(weightOut[batch.id]);
    setSaving(batch.id);
    setActionError(null);
    setResult(null);
    try {
      const response = await kitchenStockApi.recordPrepLoss(batch.id, { weightOutG: entered });
      const refreshed = await inventoryApi.currentStock({ locationId }).catch(() => stock);
      setResult(response);
      setStock(refreshed.filter((row) => row.locationId === locationId && row.quantityG > 0));
      setReloadKey((key) => key + 1);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to record prep loss.");
    } finally {
      setSaving(null);
    }
  }

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["inventory.view", "kitchen_stock.prep_loss.record"] }}>
        <PageLoading variant="data-table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["inventory.view", "kitchen_stock.prep_loss.record"] }}>
        <PageError title={t("Could not load kitchens", "تعذّر تحميل المطابخ")} message={state.error} />
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute check={{ allOf: ["inventory.view", "kitchen_stock.prep_loss.record"] }}>
      <PageContainer>
        <PageHeader
          icon={Scissors}
          iconTone="info"
          title={t("Record prep loss", "تسجيل فقد التجهيز")}
          description={t(
            "Weigh what comes back after trimming. The weight drops but none of the cost does, so the rate per gram rises and every recipe drawing on this stock pays the true post-prep price.",
            "زِن ما يتبقى بعد التنظيف. ينخفض الوزن ولا تنخفض التكلفة، فيرتفع سعر الجرام وتدفع كل وصفة تسحب من هذا المخزون السعر الحقيقي بعد التجهيز.",
          )}
        />

        {result ? (
          <StatusBanner
            tone="success"
            title={t("Prep recorded", "تم تسجيل التجهيز")}
            description={t(
              `${formatGrams(result.weightInG)} trimmed to ${formatGrams(result.weightOutG)}. ${formatMoney(result.retainedValue)} stayed with the batch, so the rate moved from ${formatNumber(result.ratePerGBefore, 4)} to ${formatNumber(result.ratePerGAfter, 4)} EGP/g.`,
              `تم تنظيف ${formatGrams(result.weightInG)} إلى ${formatGrams(result.weightOutG)}. بقيت ${formatMoney(result.retainedValue)} مع الدفعة، فانتقل السعر من ${formatNumber(result.ratePerGBefore, 4)} إلى ${formatNumber(result.ratePerGAfter, 4)} جنيه/جم.`,
            )}
          />
        ) : null}

        {actionError ? (
          <StatusBanner tone="danger" title={t("Could not record prep", "تعذّر تسجيل التجهيز")} description={actionError} />
        ) : null}

        <SectionCard
          icon={Scale}
          title={t("Choose the stock to prep", "اختر المخزون المراد تجهيزه")}
          description={t(
            "Prep applies to one stock batch at a time — each carries its own price, and trimming re-rates only that batch.",
            "يُطبَّق التجهيز على دفعة مخزون واحدة في كل مرة، فلكل دفعة سعرها الخاص ولا يُعاد تسعير غيرها.",
          )}
        >
          <FormGrid columns={2}>
            <FieldBlock label={t("Kitchen", "المطبخ")}>
              <Select value={locationId} onValueChange={setLocationId} disabled={locations.length <= 1}>
                <SelectTrigger aria-label={t("Kitchen", "المطبخ")}>
                  <SelectValue placeholder={t("Choose a kitchen", "اختر مطبخًا")} />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.code} - {language === "ar" ? location.nameAr : location.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>

            <FieldBlock label={t("Ingredient", "المكوّن")}>
              <Select value={skuId} onValueChange={setSkuId}>
                <SelectTrigger aria-label={t("Ingredient", "المكوّن")}>
                  <SelectValue placeholder={t("Choose an ingredient", "اختر مكوّنًا")} />
                </SelectTrigger>
                <SelectContent>
                  {stock.map((row) => (
                    <SelectItem key={row.skuId} value={row.skuId}>
                      {row.skuCode} - {row.skuNameEn} ({formatGrams(row.quantityG)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>
          </FormGrid>

          <DataTableScroll className="mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Received", "تاريخ الاستلام")}</TableHead>
                  <TableHead>{t("Weight in", "الوزن الداخل")}</TableHead>
                  <TableHead>{t("Rate now", "السعر الحالي")}</TableHead>
                  <TableHead>{t("Value held", "القيمة المحتفظ بها")}</TableHead>
                  <TableHead>{t("Weight out (g)", "الوزن الخارج (جم)")}</TableHead>
                  <TableHead>{t("Rate after", "السعر بعد")}</TableHead>
                  <TableHead className="text-end">{t("Action", "إجراء")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.length === 0 ? (
                  <TableEmptyRow
                    colSpan={7}
                    message={
                      skuId
                        ? t("No stock batches for this ingredient.", "لا توجد دفعات مخزون لهذا المكوّن.")
                        : t("Choose an ingredient to see its stock batches.", "اختر مكوّنًا لعرض دفعات مخزونه.")
                    }
                  />
                ) : (
                  batches.map((batch) => {
                    const entered = weightOut[batch.id] ?? "";
                    const rejection = prepRejection(batch, entered);
                    const rateAfter = rejection === null ? projectedRate(batch, Number(entered)) : null;
                    const rejectionMessage =
                      rejection === "not-positive"
                        ? t(
                            "Weigh out more than zero. A batch that comes back with nothing left is a write-off, not a prep loss.",
                            "يجب أن يكون الوزن الخارج أكبر من صفر. الدفعة التي لا يتبقى منها شيء تُعد إهدارًا لا فقد تجهيز.",
                          )
                        : rejection === "not-less"
                          ? t(
                              `Weigh out less than the ${formatGrams(batch.remainingQtyG)} that went in — prep takes weight away, it cannot add any.`,
                              `يجب أن يقل الوزن الخارج عن ${formatGrams(batch.remainingQtyG)} الداخلة، فالتجهيز ينقص الوزن ولا يزيده.`,
                            )
                          : null;
                    return (
                      <TableRow key={batch.id}>
                        <TableCell className="font-mono text-xs">
                          {new Date(batch.receivedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{formatGrams(batch.remainingQtyG)}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {formatNumber(batch.unitPricePerG, 4)} EGP/g
                        </TableCell>
                        <TableCell className="font-mono text-xs">{formatMoney(batch.remainingValue)}</TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.0001"
                            className="max-w-32"
                            aria-label={t("Weight out", "الوزن الخارج")}
                            aria-invalid={rejectionMessage !== null}
                            aria-describedby={rejectionMessage ? `${batch.id}-weight-out-error` : undefined}
                            value={entered}
                            onChange={(event) =>
                              setWeightOut((current) => ({ ...current, [batch.id]: event.target.value }))
                            }
                          />
                          {rejectionMessage ? (
                            <p
                              id={`${batch.id}-weight-out-error`}
                              role="alert"
                              className="mt-1 max-w-56 text-xs font-medium whitespace-normal text-destructive"
                            >
                              {rejectionMessage}
                            </p>
                          ) : null}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {rateAfter === null ? "-" : `${formatNumber(rateAfter, 4)} EGP/g`}
                        </TableCell>
                        <TableCell className="text-end">
                          <Button
                            size="sm"
                            disabled={rateAfter === null || saving === batch.id}
                            onClick={() => void recordPrep(batch)}
                          >
                            {saving === batch.id ? t("Recording…", "جارٍ التسجيل…") : t("Record", "تسجيل")}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
