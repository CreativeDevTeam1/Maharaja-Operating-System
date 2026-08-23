"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Archive, BookOpen, CheckCircle2, Combine, Eye, Loader2, Plus, Save, Star } from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
  DetailsDialogGrid,
  DetailsDialogItem,
  Dialog,
  DialogTrigger,
  Input,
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
  ViewDetailsDialog,
  WorkflowDialogContent,
} from "@maharaja/ui";
import {
  ConfirmDialog,
  DataTableScroll,
  FieldBlock,
  FormGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  TableActionButton,
  TableActionCell,
  TableActionHead,
  TableEmptyRow,
  TablePagination,
  UnsavedChangesGuard,
} from "@/components";
import { backendValueLabel, localizedCodeLabel, localizedName, localizeValidationMessage, toneBadge, useFactoryTranslation, usePagination } from "@/lib";
import { factoryRoutes } from "@/config/routes";
import {
  hasRecipeDraftErrors,
  type RecipeDraftLine,
  useRecipesWorkspace,
  validateRecipeDraft,
} from "../application/use-recipes-workspace";
import { RecipeBomEditor } from "./recipe-bom-editor";

type DiscardTarget = "create" | "manage" | null;

function formatFactor(value: number) {
  return Number.isFinite(value) ? value.toFixed(3) : "-";
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  const localizedMessage = localizeValidationMessage(message);

  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-destructive">
      {localizedMessage}
    </p>
  );
}

function sameVersionLine(
  draft: RecipeDraftLine,
  current: {
    ingredientItemId: string;
    quantityPerUnit: number;
    isPrimary: boolean;
  },
) {
  return draft.ingredientItemId === current.ingredientItemId
    && Number(draft.quantityPerUnit) === current.quantityPerUnit
    && draft.isPrimary === current.isPrimary;
}

export function RecipesPage() {
  const { t, language, dir } = useFactoryTranslation();
  const { can } = useSession();
  const workspace = useRecipesWorkspace();
  const pagination = usePagination(workspace.rows ?? []);
  const [createOpen, setCreateOpen] = useState(false);
  const [createAttempted, setCreateAttempted] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [manageRecipeId, setManageRecipeId] = useState<string | null>(null);
  const [manageLoading, setManageLoading] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [discardTarget, setDiscardTarget] = useState<DiscardTarget>(null);
  const manageRequest = useRef(0);

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ allOf: ["recipes.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ allOf: ["recipes.read"] }}>
        <PageError title={t("recipes.loadFailed")} message={workspace.error} />
      </ProtectedRoute>
    );
  }

  const draftErrors = validateRecipeDraft(workspace.draft);
  const draftValid = !hasRecipeDraftErrors(draftErrors);
  const draftDirty = Boolean(
    workspace.draft.name.trim()
    || workspace.draft.category.trim()
    || workspace.draft.isPublic
    || workspace.draft.outputSkuId
    || workspace.draft.bomLines.length > 1
    || workspace.draft.bomLines.some((line) => (
      line.ingredientItemId
      || line.quantityPerUnit
      || line.isPrimary
    ))
    || workspace.draft.expectedCookingLossFactor !== "0"
    || workspace.draft.expectedFreezingLossFactor !== "0"
    || workspace.draft.isComposed,
  );
  const showCreateError = (key: string, message?: string) => (
    createAttempted || workspace.touched[key] ? message : undefined
  );
  const selected = workspace.selected?.id === manageRecipeId ? workspace.selected : null;
  const selectedVersions = selected?.versions ?? [];
  const currentVersion = selectedVersions.find((version) => version.id === selected?.currentVersionId)
    ?? selectedVersions.find((version) => !version.isArchived)
    ?? selectedVersions[0]
    ?? null;
  const versionErrors = workspace.versionDraft ? validateRecipeDraft({ ...workspace.versionDraft, isComposed: selected?.isComposed }) : null;
  const versionValid = versionErrors ? !hasRecipeDraftErrors(versionErrors) : false;
  const versionDirty = Boolean(workspace.versionDraft && (
    currentVersion
      ? workspace.versionDraft.bomLines.length !== currentVersion.bomLines.length
        || workspace.versionDraft.bomLines.some((line, index) => (
          !currentVersion.bomLines[index] || !sameVersionLine(line, currentVersion.bomLines[index])
        ))
        || Number(workspace.versionDraft.expectedCookingLossFactor) !== currentVersion.expectedCookingLossFactor
        || Number(workspace.versionDraft.expectedFreezingLossFactor) !== currentVersion.expectedFreezingLossFactor
      : workspace.versionDraft.bomLines.some((line) =>
        line.ingredientItemId || line.quantityPerUnit)
  ));
  const skuById = new Map(workspace.skus.map((sku) => [sku.id, sku]));
  // A composed recipe's components can only be other recipes' finished outputs — never a
  // Finished SKU sitting orphaned with no recipe behind it, since compose has nothing to draw
  // a cost or a batch from in that case.
  const recipeOutputSkuIds = new Set(workspace.rows.filter((row) => row.outputSkuId).map((row) => row.outputSkuId as string));
  const composableComponentSkus = workspace.skus.filter((sku) => sku.classification === "Finished" && recipeOutputSkuIds.has(sku.id));
  const canManage = can({ allOf: ["recipes.manage"] });
  const canSetPrimary = can({ allOf: ["recipes.set_primary"] });
  const canSetYieldStandards = can({ allOf: ["skus.deviation_standards"] });
  const dateLocale = language === "ar" ? "ar-EG" : "en-GB";

  function requestCreateOpen(nextOpen: boolean) {
    if (nextOpen) {
      setCreateAttempted(false);
      setCreateOpen(true);
      return;
    }
    if (workspace.saving) return;
    if (draftDirty) {
      setDiscardTarget("create");
      return;
    }
    setCreateOpen(false);
    workspace.resetDraft();
  }

  async function openRecipeManagement(recipeId: string) {
    const requestId = ++manageRequest.current;
    setManageRecipeId(recipeId);
    setManageOpen(true);
    setManageLoading(true);
    const recipe = await workspace.selectRecipe(recipeId);
    if (requestId !== manageRequest.current) return;
    setManageLoading(false);
    if (!recipe) return;
    workspace.startNewVersion(recipe);
  }

  function closeRecipeManagement() {
    ++manageRequest.current;
    setManageOpen(false);
    setManageLoading(false);
    setManageRecipeId(null);
    workspace.clearSelection();
  }

  function requestManageOpen(nextOpen: boolean, recipeId: string) {
    if (nextOpen) {
      void openRecipeManagement(recipeId);
      return;
    }
    if (workspace.saving) return;
    if (versionDirty) {
      setDiscardTarget("manage");
      return;
    }
    closeRecipeManagement();
  }

  async function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateAttempted(true);
    if (!draftValid || workspace.saving) return;
    const created = await workspace.createRecipe();
    if (created) {
      setCreateOpen(false);
      setCreateAttempted(false);
    }
  }

  async function submitVersion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!versionValid || !versionDirty || workspace.saving) return;
    await workspace.submitNewVersion();
  }

  function discardPendingChanges() {
    if (discardTarget === "create") {
      workspace.resetDraft();
      setCreateAttempted(false);
      setCreateOpen(false);
    } else if (discardTarget === "manage") {
      workspace.cancelNewVersion();
      closeRecipeManagement();
    }
    setDiscardTarget(null);
  }

  return (
    <ProtectedRoute check={{ allOf: ["recipes.read"] }}>
      <PageContainer>
        <PageHeader
          icon={BookOpen}
          iconTone="info"
          title={t("recipes.title")}
          description={t("recipes.description")}
          actions={canManage ? (
            <Dialog open={createOpen} onOpenChange={requestCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="size-4" aria-hidden="true" />
                  {t("recipes.createTitle")}
                </Button>
              </DialogTrigger>
              <WorkflowDialogContent
                title={t("recipes.createTitle")}
                description={t("recipes.createDescription")}
                closeLabel={t("Close create recipe form", "إغلاق نموذج إنشاء الوصفة")}
                closeDisabled={workspace.saving}
                onClose={() => requestCreateOpen(false)}
                dir={dir}
                onInteractOutside={(event) => {
                  if (discardTarget) event.preventDefault();
                }}
                onOpenAutoFocus={(event) => {
                  event.preventDefault();
                  window.requestAnimationFrame(() => document.getElementById("create-recipe-name")?.focus());
                }}
              >
                <form className="space-y-5" noValidate onSubmit={submitCreate}>
                  <fieldset className="space-y-3" disabled={workspace.saving}>
                    <legend className="text-sm font-semibold">
                      {t("Recipe information", "معلومات الوصفة")}
                    </legend>
                    <FormGrid columns={2}>
                      <FieldBlock label={t("recipes.name")} required>
                        <Input
                          id="create-recipe-name"
                          autoComplete="off"
                          value={workspace.draft.name}
                          aria-invalid={Boolean(showCreateError("name", draftErrors.name))}
                          aria-describedby={showCreateError("name", draftErrors.name) ? "create-recipe-name-error" : undefined}
                          onChange={(event) => workspace.updateDraft({ name: event.target.value })}
                        />
                        <FieldError id="create-recipe-name-error" message={showCreateError("name", draftErrors.name)} />
                      </FieldBlock>
                      <FieldBlock label={t("recipes.nameAr")}>
                        <Input
                          id="create-recipe-name-ar"
                          dir="rtl"
                          autoComplete="off"
                          value={workspace.draft.nameAr}
                          onChange={(event) => workspace.updateDraft({ nameAr: event.target.value })}
                        />
                      </FieldBlock>
                      <FieldBlock label={t("recipes.category")} required>
                        <Input
                          id="create-recipe-category"
                          autoComplete="off"
                          value={workspace.draft.category}
                          aria-invalid={Boolean(showCreateError("category", draftErrors.category))}
                          aria-describedby={showCreateError("category", draftErrors.category) ? "create-recipe-category-error" : undefined}
                          onChange={(event) => workspace.updateDraft({ category: event.target.value })}
                        />
                        <FieldError id="create-recipe-category-error" message={showCreateError("category", draftErrors.category)} />
                      </FieldBlock>
                      <FieldBlock label={t("Output SKU", "رمز المنتج النهائي")} required>
                        <Select
                          value={workspace.draft.outputSkuId}
                          onValueChange={(outputSkuId) => workspace.updateDraft({ outputSkuId })}
                        >
                          <SelectTrigger
                            id="create-recipe-output-sku"
                            aria-label={t("Output SKU", "رمز المنتج النهائي")}
                            aria-invalid={Boolean(showCreateError("outputSkuId", draftErrors.outputSkuId))}
                            aria-describedby={showCreateError("outputSkuId", draftErrors.outputSkuId) ? "create-recipe-output-sku-error" : undefined}
                          >
                            <SelectValue placeholder={t("recipes.chooseSku")} />
                          </SelectTrigger>
                          <SelectContent>
                            {workspace.skus
                              .filter((sku) => sku.classification === "Finished")
                              .map((sku) => (
                                <SelectItem key={sku.id} value={sku.id}>
                                  {localizedCodeLabel(sku, language)}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <FieldError id="create-recipe-output-sku-error" message={showCreateError("outputSkuId", draftErrors.outputSkuId)} />
                      </FieldBlock>
                    </FormGrid>
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/10 px-3 py-2.5 sm:px-4">
                      <div>
                        <p className="text-xs font-medium">{t("recipes.public")}</p>
                        <p className="text-xs text-muted-foreground">
                          {t("Allow authorized production teams to discover this recipe.", "اسمح لفرق الإنتاج المصرح لها بالعثور على هذه الوصفة.")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={t("recipes.public")}
                          checked={workspace.draft.isPublic}
                          onCheckedChange={(isPublic) => workspace.updateDraft({ isPublic })}
                        />
                        <span className="min-w-12 text-xs text-muted-foreground">
                          {workspace.draft.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/10 px-3 py-2.5 sm:px-4">
                      <div>
                        <p className="text-xs font-medium">{t("Recipe Addition", "إضافة وصفة")}</p>
                        <p className="text-xs text-muted-foreground">
                          {t(
                            "Combine two or more already-produced recipe outputs into a new product instead of cooking raw ingredients.",
                            "اجمع ناتجَي وصفتين مُنتَجتين أو أكثر لإنشاء منتج جديد بدلاً من طهي مكونات خام.",
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          aria-label={t("Recipe Addition", "إضافة وصفة")}
                          checked={workspace.draft.isComposed}
                          onCheckedChange={workspace.setComposed}
                        />
                        <span className="min-w-16 text-xs text-muted-foreground">
                          {workspace.draft.isComposed ? t("Composed", "مركّبة") : t("Standard", "قياسية")}
                        </span>
                      </div>
                    </div>
                  </fieldset>

                  <RecipeBomEditor
                    idPrefix="create-recipe"
                    lines={workspace.draft.bomLines}
                    errors={draftErrors.bomLines}
                    skus={workspace.draft.isComposed ? composableComponentSkus : workspace.skus}
                    disabled={workspace.saving}
                    showError={showCreateError}
                    onChange={workspace.updateLine}
                    onAdd={workspace.addLine}
                    onRemove={workspace.removeLine}
                    expectations={workspace.draft}
                    onExpectationsChange={workspace.updateDraft}
                    expectationErrors={draftErrors}
                    canSetYieldStandards={canSetYieldStandards}
                    isComposed={workspace.draft.isComposed}
                    componentCountError={showCreateError("componentCount", draftErrors.componentCount)}
                  />

                  <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" disabled={workspace.saving} onClick={() => requestCreateOpen(false)}>
                      {t("goodsReceipts.cancel")}
                    </Button>
                    <Button type="submit" disabled={workspace.saving}>
                      {workspace.saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                      {workspace.saving ? t("Creating recipe…", "جارٍ إنشاء الوصفة…") : t("recipes.createTitle")}
                    </Button>
                  </div>
                </form>
              </WorkflowDialogContent>
            </Dialog>
          ) : undefined}
        />

        <StatusBanner
          tone="info"
          title={t("recipes.scopeTitle")}
          description={t("recipes.scopeDescription")}
        />

        {workspace.actionError ? (
          <StatusBanner tone="danger" title={t("recipes.actionFailed")} description={workspace.actionError} />
        ) : null}
        {workspace.actionMessage ? (
          <StatusBanner tone="success" title={t("recipes.actionCompleted")} description={workspace.actionMessage} />
        ) : null}

        <SectionCard
          icon={BookOpen}
          title={t("recipes.listTitle")}
          description={t("recipes.listDescription")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("recipes.name")}</TableHead>
                  <TableHead>{t("recipes.category")}</TableHead>
                  <TableHead>{t("recipes.versionCount")}</TableHead>
                  <TableHead>{t("recipes.visibility")}</TableHead>
                  <TableHead>{t("recipes.primary")}</TableHead>
                  <TableActionHead actionCount={2}>{t("recipes.actions")}</TableActionHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-medium">
                      <div className="flex items-center gap-2">
                        {localizedName({ nameEn: row.name, nameAr: row.nameAr }, language)}
                        {row.isComposed ? (
                          <Badge variant="outline" className={toneBadge.info}>
                            <Combine className="size-3" aria-hidden="true" />
                            {t("Composed", "مركّبة")}
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>{backendValueLabel(row.category, t)}</TableCell>
                    <TableCell className="font-mono text-xs">{row.versionCount}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={toneBadge[row.isPublic ? "success" : "default"]}>
                        {row.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {row.primaryRecipeFlag ? <CheckCircle2 className="size-4 text-success" aria-label={t("recipes.yes")} /> : "-"}
                    </TableCell>
                    <TableActionCell actionCount={2}>
                      <ViewDetailsDialog
                        trigger={<TableActionButton label={t("recipes.view")}><Eye className="size-3" aria-hidden="true" /></TableActionButton>}
                        title={t("recipes.view")}
                        description={localizedName({ nameEn: row.name, nameAr: row.nameAr }, language)}
                        closeLabel={t("Close details", "إغلاق التفاصيل")}
                        dir={dir}
                      >
                        <DetailsDialogGrid>
                          <DetailsDialogItem label={t("recipes.name")} value={localizedName({ nameEn: row.name, nameAr: row.nameAr }, language)} />
                          <DetailsDialogItem label={t("recipes.category")} value={backendValueLabel(row.category, t)} />
                          <DetailsDialogItem label={t("recipes.versionCount")} value={String(row.versionCount)} />
                          <DetailsDialogItem label={t("recipes.visibility")} value={row.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")} />
                          <DetailsDialogItem label={t("recipes.primary")} value={row.primaryRecipeFlag ? t("recipes.yes") : t("recipes.no")} />
                          <DetailsDialogItem label={t("recipes.currentVersionNumber")} value={row.currentVersionId ?? t("Not available", "غير متاح")} />
                          <DetailsDialogItem label={t("Recipe Addition", "إضافة وصفة")} value={row.isComposed ? t("Composed", "مركّبة") : t("Standard", "قياسية")} />
                          <DetailsDialogItem
                            label={t("Output SKU", "رمز المنتج النهائي")}
                            value={
                              (row.outputSkuId && workspace.skus.find((sku) => sku.id === row.outputSkuId) &&
                                localizedCodeLabel(workspace.skus.find((sku) => sku.id === row.outputSkuId)!, language)) ??
                              t("Not available", "غير متاح")
                            }
                          />
                          <DetailsDialogItem wide label={t("Version", "الإصدار")} value={`v${row.versionCount}`} />
                        </DetailsDialogGrid>
                      </ViewDetailsDialog>

                      {canManage ? <Dialog
                        open={manageOpen && manageRecipeId === row.id}
                        onOpenChange={(nextOpen) => requestManageOpen(nextOpen, row.id)}
                      >
                        <DialogTrigger asChild>
                          <TableActionButton label={t("Manage recipe versions", "إدارة إصدارات الوصفة")}>
                            <Archive className="size-3" aria-hidden="true" />
                          </TableActionButton>
                        </DialogTrigger>
                        <WorkflowDialogContent
                          title={t("Manage recipe versions", "إدارة إصدارات الوصفة")}
                          description={localizedName({ nameEn: row.name, nameAr: row.nameAr }, language)}
                          closeLabel={t("Close recipe management", "إغلاق إدارة الوصفة")}
                          closeDisabled={workspace.saving}
                          onClose={() => requestManageOpen(false, row.id)}
                          dir={dir}
                          onInteractOutside={(event) => {
                            if (archiveOpen || discardTarget) event.preventDefault();
                          }}
                        >
                          {manageLoading ? (
                            <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
                              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                              {t("Loading recipe…", "جارٍ تحميل الوصفة…")}
                            </div>
                          ) : !selected ? (
                            <StatusBanner
                              tone="danger"
                              title={t("recipes.loadFailed")}
                              description={workspace.actionError ?? t("The selected recipe could not be loaded.", "تعذر تحميل الوصفة المحددة.")}
                            />
                          ) : (
                            <div className="space-y-5">
                              <DetailsDialogGrid>
                                <DetailsDialogItem label={t("recipes.name")} value={localizedName({ nameEn: selected.name, nameAr: selected.nameAr }, language)} />
                                <DetailsDialogItem label={t("recipes.category")} value={selected.category} />
                                <DetailsDialogItem label={t("recipes.visibility")} value={selected.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")} />
                                <DetailsDialogItem label={t("recipes.primary")} value={selected.primaryRecipeFlag ? t("recipes.yes") : t("recipes.no")} />
                                <DetailsDialogItem label={t("recipes.currentVersionNumber")} value={currentVersion ? `v${currentVersion.versionNumber}` : "-"} />
                                <DetailsDialogItem label={t("recipes.versions")} value={String(selected.versions.length)} />
                                <DetailsDialogItem label={t("Recipe Addition", "إضافة وصفة")} value={selected.isComposed ? t("Composed", "مركّبة") : t("Standard", "قياسية")} />
                              </DetailsDialogGrid>

                              {selected.isComposed && canManage ? (
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/10 p-3 sm:p-4">
                                  <div>
                                    <p className="text-xs font-medium">{t("Compose this recipe", "تركيب هذه الوصفة")}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {t("Deduct components and mint output on the dedicated Compose Recipe page.", "اخصم المكونات وأصدر الناتج من صفحة تركيب الوصفة المخصصة.")}
                                    </p>
                                  </div>
                                  <Button type="button" size="sm" variant="outline" asChild>
                                    <Link href={`${factoryRoutes.recipeCompose}?recipeId=${selected.id}`}>
                                      <Combine className="size-3.5" aria-hidden="true" />
                                      {t("Compose Recipe", "تركيب الوصفة")}
                                    </Link>
                                  </Button>
                                </div>
                              ) : null}

                              {currentVersion?.isArchived ? (
                                <StatusBanner
                                  tone="warning"
                                  title={t("recipes.currentVersionArchived")}
                                  description={t("recipes.currentVersionArchivedDescription")}
                                />
                              ) : null}

                              {workspace.versionDraft && versionErrors ? (
                                <form className="space-y-4 border-t border-border pt-4" noValidate onSubmit={submitVersion}>
                                  <div>
                                    <h3 className="text-sm font-semibold">{t("recipes.newVersionTitle")}</h3>
                                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                      {t("recipes.newVersionHint")}
                                    </p>
                                  </div>
                                  <RecipeBomEditor
                                    idPrefix="manage-recipe"
                                    lines={workspace.versionDraft.bomLines}
                                    errors={versionErrors.bomLines}
                                    skus={selected?.isComposed ? composableComponentSkus : workspace.skus}
                                    disabled={workspace.saving}
                                    expectations={workspace.versionDraft}
                                    onExpectationsChange={workspace.updateVersionDraft}
                                    expectationErrors={versionErrors}
                                    canSetYieldStandards={canSetYieldStandards}
                                    onChange={workspace.updateVersionLine}
                                    onAdd={workspace.addVersionLine}
                                    onRemove={workspace.removeVersionLine}
                                    isComposed={selected?.isComposed}
                                    componentCountError={versionErrors.componentCount}
                                  />
                                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      disabled={workspace.saving || !versionDirty}
                                      onClick={() => workspace.startNewVersion()}
                                    >
                                      {t("Reset changes", "إعادة ضبط التغييرات")}
                                    </Button>
                                    <Button type="submit" disabled={workspace.saving || !versionValid || !versionDirty}>
                                      {workspace.saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
                                      {workspace.saving ? t("Saving version…", "جارٍ حفظ الإصدار…") : t("Save as new version", "حفظ كإصدار جديد")}
                                    </Button>
                                  </div>
                                </form>
                              ) : (
                                <div className="flex justify-end border-t border-border pt-4">
                                  <Button type="button" disabled={workspace.saving} onClick={() => workspace.startNewVersion()}>
                                    <Plus className="size-4" aria-hidden="true" />
                                    {t("recipes.newVersion")}
                                  </Button>
                                </div>
                              )}

                              <section className="space-y-3 border-t border-border pt-4" aria-labelledby="recipe-version-history-heading">
                                <div>
                                  <h3 id="recipe-version-history-heading" className="text-sm font-semibold">
                                    {t("Version history", "سجل الإصدارات")}
                                  </h3>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    {t("Previous BOM versions remain available for audit and historical production records.", "تبقى إصدارات قائمة المكونات السابقة متاحة للتدقيق وسجلات الإنتاج التاريخية.")}
                                  </p>
                                </div>
                                <DataTableScroll>
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead className="ps-4">{t("recipes.version")}</TableHead>
                                        <TableHead>{t("recipes.effectiveFrom")}</TableHead>
                                        <TableHead>{t("recipes.status")}</TableHead>
                                        <TableHead className="min-w-72">{t("recipes.bomLines")}</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {selectedVersions.map((version) => (
                                        <TableRow key={version.id} className={version.isArchived ? "opacity-70" : undefined}>
                                          <TableCell className="ps-4 font-mono text-xs">v{version.versionNumber}</TableCell>
                                          <TableCell className="font-mono text-xs">
                                            {new Date(version.effectiveFrom).toLocaleDateString(dateLocale, { timeZone: "Africa/Cairo" })}
                                          </TableCell>
                                          <TableCell>
                                            <Badge variant="outline" className={toneBadge[version.isArchived ? "default" : "success"]}>
                                              {version.isArchived ? t("recipes.archived") : t("recipes.active")}
                                            </Badge>
                                          </TableCell>
                                          <TableCell>
                                            <div className="space-y-1.5">
                                              {version.bomLines.length === 0 ? (
                                                <span className="text-xs text-muted-foreground">{t("recipes.noBomLines")}</span>
                                              ) : version.bomLines.map((line) => {
                                                const sku = skuById.get(line.ingredientItemId);
                                                return (
                                                  <div key={line.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                                    <span className="font-medium">{sku ? `${sku.code} - ${sku.nameEn}` : line.ingredientItemId}</span>
                                                    <span className="font-mono text-muted-foreground">{formatFactor(line.quantityPerUnit)} {t("recipes.perUnit")}</span>
                                                    {line.isPrimary ? (
                                                      <span className="font-mono text-muted-foreground">{t("Loss carrier", "المكوّن الحامل للفقد")}</span>
                                                    ) : null}
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                      {selectedVersions.length === 0 ? (
                                        <TableEmptyRow colSpan={4} message={t("recipes.noActiveVersions")} />
                                      ) : null}
                                    </TableBody>
                                  </Table>
                                </DataTableScroll>
                              </section>

                              <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:flex-wrap sm:justify-end">
                                {canSetPrimary ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={workspace.saving || selected.primaryRecipeFlag || versionDirty}
                                    onClick={() => void workspace.setPrimary()}
                                  >
                                    <Star className="size-3.5" aria-hidden="true" />
                                    {t("recipes.setPrimary")}
                                  </Button>
                                ) : null}
                                {canManage ? <Button
                                  size="sm"
                                  variant="destructive"
                                  disabled={!selected.currentVersionId || workspace.saving || currentVersion?.isArchived || versionDirty}
                                  onClick={() => setArchiveOpen(true)}
                                >
                                  <Archive className="size-3.5" aria-hidden="true" />
                                  {t("recipes.archiveCurrentVersion")}
                                </Button> : null}
                              </div>
                            </div>
                          )}
                        </WorkflowDialogContent>
                      </Dialog> : null}
                    </TableActionCell>
                  </TableRow>
                ))}
                {workspace.rows.length === 0 ? <TableEmptyRow colSpan={6} message={t("recipes.empty")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          {workspace.rows.length > 0 ? (
            <TablePagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              pageSize={pagination.pageSize}
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
            />
          ) : null}
        </SectionCard>

        <ConfirmDialog
          open={archiveOpen}
          onOpenChange={setArchiveOpen}
          title={t("recipes.archiveCurrentVersion")}
          description={t("recipes.archiveDescription")}
          confirmLabel={t("recipes.archive")}
          cancelLabel={t("goodsReceipts.cancel")}
          variant="destructive"
          onConfirm={async () => {
            await workspace.archiveCurrentVersion();
            workspace.cancelNewVersion();
          }}
        />

        <ConfirmDialog
          open={discardTarget !== null}
          onOpenChange={(open) => {
            if (!open) setDiscardTarget(null);
          }}
          title={t("Discard unsaved recipe changes?", "هل تريد تجاهل تغييرات الوصفة غير المحفوظة؟")}
          description={t("The values entered in this recipe workflow will be discarded.", "سيتم تجاهل القيم المُدخلة في سير عمل الوصفة.")}
          confirmLabel={t("Discard changes", "تجاهل التغييرات")}
          cancelLabel={t("goodsReceipts.keepEditing")}
          variant="destructive"
          onConfirm={discardPendingChanges}
        />

        <UnsavedChangesGuard
          dirty={!workspace.saving && ((createOpen && draftDirty) || (manageOpen && versionDirty))}
          title={t("goodsReceipts.unsavedChanges")}
          description={t("Your recipe changes have not been saved. Leave this page and discard them?", "لم يتم حفظ تغييرات الوصفة. هل تريد مغادرة هذه الصفحة والتخلي عنها؟")}
          leaveLabel={t("goodsReceipts.leaveWithoutSaving")}
          stayLabel={t("goodsReceipts.keepEditing")}
          backHref="/dashboard/production/recipes"
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
