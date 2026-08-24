"use client";

import { useEffect, useState } from "react";
import { Scale, Scissors } from "lucide-react";
import type {
  CurrentStockResponse,
  LocationResponse,
  PrepBatchResponse,
  Sku,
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
function prepRejection(availableG: number, rawInput: string, preparedOutput: string) {
  if (rawInput.trim() === "" || preparedOutput.trim() === "") return "empty" as const;
  const rawInputWeightG = Number(rawInput);
  const weightOutG = Number(preparedOutput);
  if (!Number.isFinite(rawInputWeightG) || rawInputWeightG <= 0) return "bad-input" as const;
  if (!Number.isFinite(weightOutG) || weightOutG <= 0) return "not-positive" as const;
  if (rawInputWeightG > availableG) return "too-much-raw" as const;
  if (weightOutG > rawInputWeightG) return "too-large" as const;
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
  const [rawInput, setRawInput] = useState("");
  const [weightOut, setWeightOut] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [result, setResult] = useState<PrepBatchResponse | null>(null);
  const selectedSku = stock.find((row) => row.skuId === skuId);
  const preparedCode = selectedSku?.skuCode.startsWith("RAW-") ? `PREP-${selectedSku.skuCode.slice(4)}` : "";
  const preparedSku = preparedCode
    ? skus.find((sku) => sku.classification === "Prepared" && sku.code === preparedCode)
    : undefined;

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
        setStock(rows.filter((row) => row.locationId === locationId && row.quantityG > 0 && ["Raw", "Both"].includes(row.classification)));
        setSkuId("");
        setRawInput("");
        setWeightOut("");
      })
      .catch(() => {
        if (active) setStock([]);
      });
    return () => {
      active = false;
    };
  }, [locationId]);

  async function recordPrep() {
    if (!selectedSku) return;
    const rawInputWeightG = Number(rawInput);
    const preparedOutputWeightG = Number(weightOut);
    setSaving(true);
    setActionError(null);
    setResult(null);
    try {
      const response = await kitchenStockApi.createPrepBatch({
        rawSkuId: selectedSku.skuId,
        locationId,
        rawInputWeightG,
        preparedOutputWeightG,
      });
      const refreshed = await inventoryApi.currentStock({ locationId }).catch(() => stock);
      setResult(response);
      setStock(refreshed.filter((row) => row.locationId === locationId && row.quantityG > 0));
      setRawInput("");
      setWeightOut("");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to record prep loss.");
    } finally {
      setSaving(false);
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
            "Pick one raw source batch, then enter raw input and prepared output weights. The prepared SKU is selected automatically.",
            "اختر دفعة خام واحدة، ثم أدخل وزن الخام الداخل والمجهز الخارج. يتم اختيار الصنف المجهز تلقائيًا.",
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
              <div className="flex min-h-10 items-center rounded-md border bg-muted/40 px-3 text-sm">
                {preparedSku
                  ? `${preparedSku.code} - ${language === "ar" ? preparedSku.nameAr : preparedSku.nameEn}`
                  : skuId
                    ? t("No matching prepared SKU", "لا يوجد صنف مجهز مطابق")
                    : t("Choose an ingredient", "اختر مكوّنًا")}
              </div>
            </FieldBlock>
          </FormGrid>

          <DataTableScroll className="mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Available raw", "الخام المتاح")}</TableHead>
                  <TableHead>{t("Average cost", "متوسط التكلفة")}</TableHead>
                  <TableHead>{t("Value held", "القيمة المحتفظ بها")}</TableHead>
                  <TableHead>{t("Raw in (g)", "الخام الداخل (جم)")}</TableHead>
                  <TableHead>{t("Prepared out (g)", "المجهز الخارج (جم)")}</TableHead>
                  <TableHead>{t("Prepared cost/g", "تكلفة الجرام المجهز")}</TableHead>
                  <TableHead className="text-end">{t("Action", "إجراء")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!selectedSku ? (
                  <TableEmptyRow
                    colSpan={7}
                    message={t("Choose an ingredient to prepare.", "اختر مكوّنًا لتجهيزه.")}
                  />
                ) : (
                  (() => {
                    const rawInputWeightG = Number(rawInput);
                    const rejection = prepRejection(selectedSku.quantityG, rawInput, weightOut);
                    const retainedValue = rejection === null ? rawInputWeightG * selectedSku.currentWacPerG : null;
                    const rateAfter = retainedValue === null ? null : retainedValue / Number(weightOut);
                    const rejectionMessage =
                      rejection === "bad-input"
                        ? t("Raw input must be greater than zero.", "يجب أن يكون الخام الداخل أكبر من صفر.")
                        : rejection === "too-much-raw"
                          ? t(
                              `Raw input cannot exceed ${formatGrams(selectedSku.quantityG)} available.`,
                              `لا يمكن أن يتجاوز الخام الداخل ${formatGrams(selectedSku.quantityG)} المتاح.`,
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
                      <TableRow key={selectedSku.skuId}>
                        <TableCell className="font-mono text-xs">{formatGrams(selectedSku.quantityG)}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {formatNumber(selectedSku.currentWacPerG, 4)} EGP/g
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {retainedValue === null ? "-" : formatMoney(retainedValue)}
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            max={selectedSku.quantityG}
                            step="0.0001"
                            className="max-w-32"
                            aria-label={t("Raw input", "الخام الداخل")}
                            value={rawInput}
                            onChange={(event) => setRawInput(event.target.value)}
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
                            aria-describedby={rejectionMessage ? "weight-out-error" : undefined}
                            value={weightOut}
                            onChange={(event) => setWeightOut(event.target.value)}
                          />
                          {rejectionMessage ? (
                            <p
                              id="weight-out-error"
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
                            disabled={rateAfter === null || saving || !preparedSku}
                            onClick={() => void recordPrep()}
                          >
                            {saving ? t("Recording…", "جارٍ التسجيل…") : t("Create batch", "إنشاء دفعة")}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })()
                )}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>
      </PageContainer>
    </ProtectedRoute>
  );
}
