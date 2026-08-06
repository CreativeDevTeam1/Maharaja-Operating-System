"use client";

import { useEffect, useState } from "react";
import { Scale, Scissors } from "lucide-react";
import type {
  CurrentStockResponse,
  LocationResponse,
  PrepBatchResponse,
  Sku,
  StockBatchResponse,
} from "@maharaja/api/factory";
import { ProtectedRoute } from "@maharaja/auth";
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
import { inventoryApi, kitchenStockApi, locationsApi, skusApi } from "@/lib/api";

type PageState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; error: string };

/**
 * Why the entered weight cannot be recorded, or null when it can. Both the message and the
 * button's disabled state read this, so a blocked Record button always has a stated reason —
 * these are the same two rules the domain enforces, said before the request rather than after.
 */
function prepRejection(batch: StockBatchResponse, entered: string) {
  if (entered.trim() === "") return "empty" as const;
  const weightOutG = Number(entered);
  if (!Number.isFinite(weightOutG) || weightOutG <= 0) return "not-positive" as const;
  if (weightOutG > batch.remainingQtyG) return "too-large" as const;
  return null;
}

export function KitchenPrepPage() {
  const { t, language } = useFactoryTranslation();

  const [state, setState] = useState<PageState>({ status: "loading" });
  const [locations, setLocations] = useState<LocationResponse[]>([]);
  const [locationId, setLocationId] = useState("");
  const [stock, setStock] = useState<CurrentStockResponse[]>([]);
  const [skus, setSkus] = useState<Sku[]>([]);
  const [skuId, setSkuId] = useState("");
  const [preparedSkuId, setPreparedSkuId] = useState("");
  const [batches, setBatches] = useState<StockBatchResponse[]>([]);
  const [rawInput, setRawInput] = useState<Record<string, string>>({});
  const [weightOut, setWeightOut] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [result, setResult] = useState<PrepBatchResponse | null>(null);
  /** Bumped after recording so the batch list refetches with the new rate. */
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        // Every kitchen: one Kitchen Manager preps for all of them.
        const [all, skuRows] = await Promise.all([
          locationsApi.list({ type: "Kitchen", isActive: true }),
          skusApi.list({ includeInactive: false }).catch(() => [] as Sku[]),
        ]);
        if (!active) return;
        setLocations(all);
        setSkus(skuRows);
        setLocationId(all[0]?.id ?? "");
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
  }, []);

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
        setRawInput({});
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
    const rawInputWeightG = Number(rawInput[batch.id] || batch.remainingQtyG);
    const preparedOutputWeightG = Number(weightOut[batch.id]);
    setSaving(batch.id);
    setActionError(null);
    setResult(null);
    try {
      const response = await kitchenStockApi.recordPrepBatch(batch.id, {
        rawInputWeightG,
        preparedOutputSkuId: preparedSkuId,
        preparedOutputWeightG,
      });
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
          title={t("Prep Batches", "دفعات التجهيز")}
          description={t(
            "Convert raw kitchen stock into prepared SKU stock. The full raw input cost stays with the prepared output batch.",
            "حوّل مخزون المطبخ الخام إلى صنف مجهز. تبقى تكلفة الخام كاملة مع دفعة المخرج المجهز.",
          )}
        />

        {result ? (
          <StatusBanner
            tone="success"
            title={t("Prep recorded", "تم تسجيل التجهيز")}
            description={t(
              `Raw in: ${formatGrams(result.weightInG)}. Prepared out: ${formatGrams(result.weightOutG)}. Prep loss: ${formatGrams(result.lostQtyG)}. Cost retained: ${formatMoney(result.retainedValue)}. Prepared cost/g: ${formatNumber(result.ratePerGAfter, 4)} EGP/g.`,
              `الخام الداخل: ${formatGrams(result.weightInG)}. المجهز الخارج: ${formatGrams(result.weightOutG)}. فقد التجهيز: ${formatGrams(result.lostQtyG)}. التكلفة المحتفظ بها: ${formatMoney(result.retainedValue)}. تكلفة الجرام المجهز: ${formatNumber(result.ratePerGAfter, 4)} جنيه/جم.`,
            )}
          />
        ) : null}

        {actionError ? (
          <StatusBanner tone="danger" title={t("Could not record prep", "تعذّر تسجيل التجهيز")} description={actionError} />
        ) : null}

        <SectionCard
          icon={Scale}
          title={t("Create prepared stock", "إنشاء مخزون مجهز")}
          description={t(
            "Pick one raw source batch, choose the prepared SKU it becomes, then enter raw input and prepared output weights.",
            "اختر دفعة خام واحدة، ثم اختر الصنف المجهز الناتج، وأدخل وزن الخام الداخل والمجهز الخارج.",
          )}
        >
          <FormGrid columns={3}>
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

            <FieldBlock label={t("Prepared output SKU", "صنف المخرج المجهز")}>
              <Select value={preparedSkuId} onValueChange={setPreparedSkuId}>
                <SelectTrigger aria-label={t("Prepared output SKU", "صنف المخرج المجهز")}>
                  <SelectValue placeholder={t("Choose prepared SKU", "اختر الصنف المجهز")} />
                </SelectTrigger>
                <SelectContent>
                  {(skus.some((sku) => sku.classification === "Prepared")
                    ? skus.filter((sku) => sku.classification === "Prepared")
                    : skus
                  ).map((sku) => (
                    <SelectItem key={sku.id} value={sku.id}>
                      {sku.code} - {sku.nameEn}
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
                  <TableHead>{t("Available raw", "الخام المتاح")}</TableHead>
                  <TableHead>{t("Rate now", "السعر الحالي")}</TableHead>
                  <TableHead>{t("Value held", "القيمة المحتفظ بها")}</TableHead>
                  <TableHead>{t("Raw in (g)", "الخام الداخل (جم)")}</TableHead>
                  <TableHead>{t("Prepared out (g)", "المجهز الخارج (جم)")}</TableHead>
                  <TableHead>{t("Prepared cost/g", "تكلفة الجرام المجهز")}</TableHead>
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
                    const rawEntered = rawInput[batch.id] ?? String(batch.remainingQtyG);
                    const rawInputWeightG = Number(rawEntered);
                    const entered = weightOut[batch.id] ?? "";
                    const rejection =
                      !Number.isFinite(rawInputWeightG) || rawInputWeightG <= 0 || rawInputWeightG > batch.remainingQtyG
                        ? "bad-input"
                        : prepRejection({ ...batch, remainingQtyG: rawInputWeightG }, entered);
                    const rateAfter = rejection === null ? (rawInputWeightG * batch.unitPricePerG) / Number(entered) : null;
                    const rejectionMessage =
                      rejection === "bad-input"
                        ? t(
                            `Raw input must be greater than zero and no more than ${formatGrams(batch.remainingQtyG)}.`,
                            `يجب أن يكون الخام الداخل أكبر من صفر ولا يتجاوز ${formatGrams(batch.remainingQtyG)}.`,
                          )
                        : rejection === "not-positive"
                        ? t(
                            "Weigh out more than zero. A batch that comes back with nothing left is a write-off, not a prep loss.",
                            "يجب أن يكون الوزن الخارج أكبر من صفر. الدفعة التي لا يتبقى منها شيء تُعد إهدارًا لا فقد تجهيز.",
                          )
                        : rejection === "too-large"
                          ? t(
                              `Prepared output cannot exceed the ${formatGrams(rawInputWeightG)} raw input.`,
                              `لا يمكن أن يتجاوز المخرج المجهز ${formatGrams(rawInputWeightG)} من الخام الداخل.`,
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
                            max={batch.remainingQtyG}
                            step="0.0001"
                            className="max-w-32"
                            aria-label={t("Raw input", "الخام الداخل")}
                            value={rawEntered}
                            onChange={(event) =>
                              setRawInput((current) => ({ ...current, [batch.id]: event.target.value }))
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            step="0.0001"
                            className="max-w-32"
                            aria-label={t("Prepared output", "المجهز الخارج")}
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
                            disabled={rateAfter === null || saving === batch.id || !preparedSkuId}
                            onClick={() => void recordPrep(batch)}
                          >
                            {saving === batch.id ? t("Recording…", "جارٍ التسجيل…") : t("Create batch", "إنشاء دفعة")}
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
