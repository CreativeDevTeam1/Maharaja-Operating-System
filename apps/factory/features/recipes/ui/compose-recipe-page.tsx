"use client";

import * as React from "react";
import { Combine, Loader2, PackageCheck, Search } from "lucide-react";
import type { ComposeRecipeResponse, RecipeResponse, RecipeSummaryResponse, Sku } from "@maharaja/api/factory";
import { ProtectedRoute } from "@maharaja/auth";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@maharaja/ui";
import {
  FieldBlock,
  Metric,
  MetricGrid,
  PageContainer,
  PageHeader,
  SectionCard,
  StatusBanner,
} from "@/components";
import { formatGrams, formatMoney, localizedCodeLabel, useFactoryTranslation } from "@/lib";
import { recipesApi, skusApi } from "@/lib/api";

/**
 * "Recipe Addition": dedicated page for producing a composed recipe's output, kept separate
 * from the recipe list/edit workflow — composing is an operator action taken repeatedly
 * against an already-defined recipe, not a step in defining one.
 */
export function ComposeRecipePage({ initialRecipeId = "" }: { initialRecipeId?: string }) {
  const { t, language } = useFactoryTranslation();

  const [recipes, setRecipes] = React.useState<RecipeSummaryResponse[]>([]);
  const [skus, setSkus] = React.useState<Sku[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [recipeId, setRecipeId] = React.useState(initialRecipeId);
  const [recipe, setRecipe] = React.useState<RecipeResponse | null>(null);
  const [recipeLoading, setRecipeLoading] = React.useState(false);
  const [recipeError, setRecipeError] = React.useState<string | null>(null);

  const [multiplier, setMultiplier] = React.useState("1");
  const [composing, setComposing] = React.useState(false);
  const [composeError, setComposeError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<ComposeRecipeResponse | null>(null);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      recipesApi.list({ limit: 200 }),
      skusApi.list({ includeInactive: false }),
    ])
      .then(([recipeRows, skuRows]) => {
        if (!active) return;
        setRecipes(recipeRows.filter((row) => row.isComposed));
        setSkus(skuRows);
        setLoading(false);
      })
      .catch((cause) => {
        if (!active) return;
        setLoadError(cause instanceof Error ? cause.message : "Failed to load composed recipes.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadRecipe = React.useCallback((id: string) => {
    if (!id) {
      setRecipe(null);
      return;
    }
    setRecipeLoading(true);
    setRecipeError(null);
    setResult(null);
    recipesApi.get(id)
      .then((loaded) => setRecipe(loaded))
      .catch((cause) => setRecipeError(cause instanceof Error ? cause.message : "Failed to load recipe."))
      .finally(() => setRecipeLoading(false));
  }, []);

  React.useEffect(() => {
    if (initialRecipeId) loadRecipe(initialRecipeId);
    // Only on mount — selecting from the dropdown afterwards drives loads itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectRecipe(id: string) {
    setRecipeId(id);
    loadRecipe(id);
  }

  const skuById = new Map(skus.map((sku) => [sku.id, sku]));
  const currentVersion = recipe?.versions.find((version) => version.id === recipe.currentVersionId)
    ?? recipe?.versions[0]
    ?? null;
  const multiplierNumber = Number(multiplier);
  const multiplierValid = Number.isInteger(multiplierNumber) && multiplierNumber >= 1 && multiplierNumber <= 1000;
  const canCompose = Boolean(recipe && multiplierValid && !composing);

  async function submitCompose() {
    if (!recipe || !multiplierValid) return;
    setComposing(true);
    setComposeError(null);
    setResult(null);
    try {
      const response = await recipesApi.compose(recipe.id, { multiplier: multiplierNumber });
      setResult(response);
    } catch (cause) {
      setComposeError(cause instanceof Error ? cause.message : "Failed to compose recipe.");
    } finally {
      setComposing(false);
    }
  }

  return (
    <ProtectedRoute check={{ allOf: ["production_batches.manage"] }}>
      <PageContainer>
        <PageHeader
          icon={Combine}
          iconTone="info"
          title={t("Compose Recipe", "تركيب الوصفة")}
          description={t(
            "Recipe Addition: combine a composed recipe's component outputs into its own output — one transaction, no cooking step.",
            "إضافة وصفة: اجمع نواتج مكونات وصفة مركّبة في ناتجها الخاص — عملية واحدة بلا خطوة طهي.",
          )}
        />

        {loadError ? <StatusBanner tone="danger" title={t("Could not load composed recipes", "تعذر تحميل الوصفات المركّبة")} description={loadError} /> : null}

        <SectionCard
          icon={Search}
          title={t("Choose a composed recipe", "اختر وصفة مركّبة")}
          description={t("Only recipes created with Recipe Addition turned on can be composed here.", "يمكن تركيب الوصفات التي أُنشئت بتفعيل إضافة الوصفة فقط من هنا.")}
        >
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" />{t("Loading…", "جارٍ التحميل…")}</p>
          ) : recipes.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No composed recipes exist yet — create one from the Recipes page first.", "لا توجد وصفات مركّبة بعد — أنشئ واحدة من صفحة الوصفات أولاً.")}</p>
          ) : (
            <FieldBlock label={t("Composed recipe", "الوصفة المركّبة")} required>
              <Select value={recipeId} onValueChange={selectRecipe}>
                <SelectTrigger aria-label={t("Composed recipe", "الوصفة المركّبة")}>
                  <SelectValue placeholder={t("Choose a recipe", "اختر وصفة")} />
                </SelectTrigger>
                <SelectContent>
                  {recipes.map((row) => (
                    <SelectItem key={row.id} value={row.id}>{row.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FieldBlock>
          )}
        </SectionCard>

        {recipeError ? <StatusBanner tone="danger" title={t("Could not load recipe", "تعذر تحميل الوصفة")} description={recipeError} /> : null}

        {recipeLoading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" />{t("Loading recipe…", "جارٍ تحميل الوصفة…")}</p>
        ) : null}

        {recipe && currentVersion && !recipeLoading ? (
          <>
            <SectionCard
              icon={PackageCheck}
              title={t("Components required", "المكونات المطلوبة")}
              description={t("Per unit of output — multiplied below by how many units you're producing.", "لكل وحدة ناتج — يُضرب أدناه في عدد الوحدات المطلوبة.")}
            >
              <div className="space-y-2">
                {currentVersion.bomLines.map((line) => {
                  const sku = skuById.get(line.ingredientItemId);
                  const requiredNow = multiplierNumber > 0 ? line.quantityPerUnit * multiplierNumber : null;
                  return (
                    <div key={line.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 p-3">
                      <span className="text-sm font-medium">{sku ? localizedCodeLabel(sku, language) : line.ingredientItemId}</span>
                      <span className="font-mono text-xs text-muted-foreground" dir="ltr">
                        {formatGrams(line.quantityPerUnit)} {t("per unit", "لكل وحدة")}
                        {requiredNow !== null ? ` · ${formatGrams(requiredNow)} ${t("needed now", "مطلوب الآن")}` : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </SectionCard>

            <SectionCard
              icon={Combine}
              title={t("Compose now", "تركيب الآن")}
              description={t(
                "Deducts each component from wherever its stock actually sits and mints this recipe's output in Main Kitchen — not a location you choose.",
                "يخصم كل مكوّن من حيث يوجد مخزونه فعليًا، ويصدر ناتج هذه الوصفة في المطبخ الرئيسي — دون اختيار موقع.",
              )}
            >
              <FieldBlock label={t("Multiplier (whole units)", "المضاعف (وحدات كاملة)")} required className="max-w-xs">
                <Input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="1000"
                  step="1"
                  dir="ltr"
                  value={multiplier}
                  onChange={(event) => setMultiplier(event.target.value)}
                />
              </FieldBlock>

              {composeError ? <StatusBanner tone="danger" title={t("Compose failed", "فشل التركيب")} description={composeError} /> : null}

              {result ? (
                <>
                  <StatusBanner
                    tone="success"
                    title={t("Composed successfully", "تم التركيب بنجاح")}
                    description={t(
                      `${formatGrams(result.outputQuantityG)} produced at ${result.costPerG.toFixed(4)} EGP/g.`,
                      `تم إنتاج ${formatGrams(result.outputQuantityG)} بتكلفة ${result.costPerG.toFixed(4)} جنيه/جم.`,
                    )}
                  />
                  <MetricGrid columns={3}>
                    <Metric icon={PackageCheck} label={t("Output produced", "الناتج المُنتَج")} value={formatGrams(result.outputQuantityG)} />
                    <Metric icon={Combine} label={t("Total cost", "التكلفة الإجمالية")} value={formatMoney(result.totalCost)} />
                    <Metric icon={Combine} label={t("Cost per gram", "التكلفة لكل جرام")} value={`${result.costPerG.toFixed(4)} EGP/g`} />
                  </MetricGrid>
                </>
              ) : null}

              <div className="flex justify-end pt-2">
                <Button type="button" disabled={!canCompose} onClick={() => void submitCompose()}>
                  {composing ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Combine className="size-3.5" aria-hidden="true" />}
                  {composing ? t("Composing…", "جارٍ التركيب…") : t("Compose", "تركيب")}
                </Button>
              </div>
            </SectionCard>
          </>
        ) : null}
      </PageContainer>
    </ProtectedRoute>
  );
}
