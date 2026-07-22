"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Archive, BookOpen, CheckCircle2, Eye, Plus, Star, Trash2 } from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
  DetailsPopoverGrid,
  DetailsPopoverItem,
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
  ViewDetailsPopover,
} from "@maharaja/ui";
import {
  ConfirmDialog,
  DataTableScroll,
  FieldBlock,
  FormGrid,
  Metric,
  MetricGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
  StickyActionsCell,
  StickyActionsHead,
  TableActionButton,
  TableEmptyRow,
  TablePagination,
  UnsavedChangesGuard,
} from "@/components";
import { toneBadge, useFactoryTranslation, usePagination } from "@/lib";
import { hasRecipeDraftErrors, useRecipesWorkspace, validateRecipeDraft } from "../application/use-recipes-workspace";

function formatFactor(value: number) {
  return Number.isFinite(value) ? value.toFixed(3) : "-";
}

/** Inline field error announced to screen readers the moment it appears. */
function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

export function RecipesPage() {
  const { t, language, dir, isRtl } = useFactoryTranslation();
  const { user } = useSession();
  const workspace = useRecipesWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pagination = usePagination(workspace.rows ?? []);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const selectedRecipeId = searchParams.get("recipe");

  useEffect(() => {
    if (workspace.status !== "ready") return;
    if (selectedRecipeId && workspace.selected?.id !== selectedRecipeId) {
      void workspace.selectRecipe(selectedRecipeId);
    } else if (!selectedRecipeId && workspace.selected) {
      workspace.clearSelection();
    }
  }, [selectedRecipeId, workspace]);

  function openRecipe(id: string) {
    const next = new URLSearchParams(searchParams.toString());
    next.set("recipe", id);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
        <PageError title={t("recipes.loadFailed")} message={workspace.error} />
      </ProtectedRoute>
    );
  }

  const draftErrors = validateRecipeDraft(workspace.draft);
  const draftValid = !hasRecipeDraftErrors(draftErrors);
  const draftDirty = Boolean(
    workspace.draft.name.trim() ||
    workspace.draft.category.trim() ||
    workspace.draft.bomLines.some((line) => line.ingredientItemId || line.quantityPerUnit),
  );
  const showError = (key: string, message?: string) => (workspace.touched[key] ? message : undefined);
  const versionErrors = workspace.versionDraft ? validateRecipeDraft(workspace.versionDraft) : null;
  const versionValid = versionErrors ? !hasRecipeDraftErrors(versionErrors) : false;
  const skuById = new Map(workspace.skus.map((sku) => [sku.id, sku]));
  const selectedVersions = workspace.selected?.versions ?? [];
  const currentVersion = selectedVersions.find((version) => version.id === workspace.selected?.currentVersionId) ?? selectedVersions[0] ?? null;
  const activeVersions = selectedVersions.filter((version) => !version.isArchived);
  const archivedVersions = selectedVersions.filter((version) => version.isArchived);
  const canSetPrimary = user?.role === "general_manager";
  const scopeCopy = language === "ar"
    ? {
        title: "نطاق عمليات المطبخ",
        description: "تتم مشاركة الوصفات وإصدارات قوائم المكونات بين المطبخ الرئيسي ومطبخ التوابل، وتتوفر فقط لمديري المطبخ والمديرين العامين المصرح لهم.",
      }
    : {
        title: "Kitchen Operations scope",
        description: "Recipe masters and BOM versions are shared across Main Kitchen and Spices Kitchen and are available only to authorized Kitchen Managers and General Managers.",
      };

  return (
    <ProtectedRoute check={{ roles: ["general_manager", "kitchen_manager"] }}>
      <PageContainer>
        <PageHeader
          icon={BookOpen}
          iconTone="info"
          title={t("recipes.title")}
          description={t("recipes.description")}
          actions={
            <Button size="sm" disabled={!draftValid || workspace.saving} onClick={() => void workspace.createRecipe()}>
              <Plus className="size-3.5" />
              {t("recipes.create")}
            </Button>
          }
        />

        <StatusBanner
          tone="info"
          title={scopeCopy.title}
          description={scopeCopy.description}
        />

        {workspace.actionError ? (
          <StatusBanner tone="danger" title={t("recipes.actionFailed")} description={workspace.actionError} />
        ) : null}
        {workspace.actionMessage ? (
          <StatusBanner tone="success" title={t("recipes.actionCompleted")} description={workspace.actionMessage} />
        ) : null}

        <SectionCard
          icon={Plus}
          title={t("recipes.createTitle")}
          description={t("recipes.createDescription")}
        >
          <FormGrid columns={3}>
            <FieldBlock label={t("recipes.name")} required>
              <Input
                value={workspace.draft.name}
                aria-invalid={Boolean(showError("name", draftErrors.name))}
                aria-describedby={showError("name", draftErrors.name) ? "recipe-name-error" : undefined}
                onChange={(event) => workspace.updateDraft({ name: event.target.value })}
              />
              <FieldError id="recipe-name-error" message={showError("name", draftErrors.name)} />
            </FieldBlock>
            <FieldBlock label={t("recipes.category")} required>
              <Input
                value={workspace.draft.category}
                aria-invalid={Boolean(showError("category", draftErrors.category))}
                aria-describedby={showError("category", draftErrors.category) ? "recipe-category-error" : undefined}
                onChange={(event) => workspace.updateDraft({ category: event.target.value })}
              />
              <FieldError id="recipe-category-error" message={showError("category", draftErrors.category)} />
            </FieldBlock>
            <FieldBlock label={t("recipes.public")}>
              <div className="flex h-10 items-center gap-2">
                <Switch aria-label={t("recipes.public")} checked={workspace.draft.isPublic} onCheckedChange={(isPublic) => workspace.updateDraft({ isPublic })} />
                <span className="text-sm text-muted-foreground">{workspace.draft.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")}</span>
              </div>
            </FieldBlock>
          </FormGrid>

          <div className="mt-4 space-y-3">
            {workspace.draft.bomLines.map((line, index) => (
              <div key={index} className="rounded-md border border-border/60 p-3">
                <FormGrid columns={4}>
                  <FieldBlock label={t("recipes.ingredientSku")} required>
                    <Select value={line.ingredientItemId} onValueChange={(ingredientItemId) => workspace.updateLine(index, { ingredientItemId })}>
                      <SelectTrigger
                        aria-label={t("recipes.ingredientSku")}
                        aria-invalid={Boolean(showError(`bom.${index}.ingredientItemId`, draftErrors.bomLines[index]?.ingredientItemId))}
                        aria-describedby={showError(`bom.${index}.ingredientItemId`, draftErrors.bomLines[index]?.ingredientItemId) ? `recipe-bom-${index}-sku-error` : undefined}
                      >
                        <SelectValue placeholder={t("recipes.chooseSku")} />
                      </SelectTrigger>
                      <SelectContent>
                        {workspace.skus.map((sku) => (
                          <SelectItem key={sku.id} value={sku.id}>{sku.code} - {sku.nameEn}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError id={`recipe-bom-${index}-sku-error`} message={showError(`bom.${index}.ingredientItemId`, draftErrors.bomLines[index]?.ingredientItemId)} />
                  </FieldBlock>
                  <FieldBlock label={t("recipes.quantityPerUnit")} required>
                    <Input
                      type="number"
                      min="0"
                      step="0.001"
                      value={line.quantityPerUnit}
                      aria-invalid={Boolean(showError(`bom.${index}.quantityPerUnit`, draftErrors.bomLines[index]?.quantityPerUnit))}
                      aria-describedby={showError(`bom.${index}.quantityPerUnit`, draftErrors.bomLines[index]?.quantityPerUnit) ? `recipe-bom-${index}-qty-error` : undefined}
                      onChange={(event) => workspace.updateLine(index, { quantityPerUnit: event.target.value })}
                    />
                    <FieldError id={`recipe-bom-${index}-qty-error`} message={showError(`bom.${index}.quantityPerUnit`, draftErrors.bomLines[index]?.quantityPerUnit)} />
                  </FieldBlock>
                  <FieldBlock label={t("recipes.cookingLossFactor")} required>
                    <Input
                      type="number"
                      min="0"
                      max="1"
                      step="0.01"
                      value={line.cookingLossFactor}
                      aria-invalid={Boolean(showError(`bom.${index}.cookingLossFactor`, draftErrors.bomLines[index]?.cookingLossFactor))}
                      aria-describedby={showError(`bom.${index}.cookingLossFactor`, draftErrors.bomLines[index]?.cookingLossFactor) ? `recipe-bom-${index}-loss-error` : undefined}
                      onChange={(event) => workspace.updateLine(index, { cookingLossFactor: event.target.value })}
                    />
                    <FieldError id={`recipe-bom-${index}-loss-error`} message={showError(`bom.${index}.cookingLossFactor`, draftErrors.bomLines[index]?.cookingLossFactor)} />
                  </FieldBlock>
                  <FieldBlock label={t("recipes.yieldAdjustmentFactor")} required>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.yieldAdjustmentFactor}
                      aria-invalid={Boolean(showError(`bom.${index}.yieldAdjustmentFactor`, draftErrors.bomLines[index]?.yieldAdjustmentFactor))}
                      aria-describedby={showError(`bom.${index}.yieldAdjustmentFactor`, draftErrors.bomLines[index]?.yieldAdjustmentFactor) ? `recipe-bom-${index}-yield-error` : undefined}
                      onChange={(event) => workspace.updateLine(index, { yieldAdjustmentFactor: event.target.value })}
                    />
                    <FieldError id={`recipe-bom-${index}-yield-error`} message={showError(`bom.${index}.yieldAdjustmentFactor`, draftErrors.bomLines[index]?.yieldAdjustmentFactor)} />
                  </FieldBlock>
                </FormGrid>
                <div className="mt-2 flex justify-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => workspace.removeLine(index)} disabled={workspace.draft.bomLines.length === 1}>
                    <Trash2 className="size-3.5" />
                    {t("recipes.removeLine")}
                  </Button>
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={workspace.addLine}>
              <Plus className="size-3.5" />
              {t("recipes.addBomLine")}
            </Button>
          </div>
        </SectionCard>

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
                  <StickyActionsHead minWidth="8rem">{t("recipes.actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-medium">{row.name}</TableCell>
                    <TableCell>{row.category}</TableCell>
                    <TableCell className="font-mono text-xs">{row.versionCount}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={toneBadge[row.isPublic ? "success" : "default"]}>
                        {row.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")}
                      </Badge>
                    </TableCell>
                    <TableCell>{row.primaryRecipeFlag ? <CheckCircle2 className="size-4 text-success" /> : "-"}</TableCell>
                    <StickyActionsCell>
                      <ViewDetailsPopover
                        trigger={<TableActionButton label={t("recipes.view")}><Eye className="size-3" /></TableActionButton>}
                        title={t("recipes.view")}
                        description={row.name}
                        closeLabel={t("Close details", "إغلاق التفاصيل")}
                        side={isRtl ? "left" : "right"}
                        align="start"
                        dir={dir}
                      >
                        <DetailsPopoverGrid>
                          <DetailsPopoverItem label={t("recipes.name")} value={row.name} />
                          <DetailsPopoverItem label={t("recipes.category")} value={row.category} />
                          <DetailsPopoverItem label={t("recipes.versionCount")} value={String(row.versionCount)} />
                          <DetailsPopoverItem label={t("recipes.visibility")} value={row.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")} />
                          <DetailsPopoverItem label={t("recipes.primary")} value={row.primaryRecipeFlag ? t("recipes.yes") : t("recipes.no")} />
                          <DetailsPopoverItem label={t("Current version", "الإصدار الحالي")} value={row.currentVersionId ?? t("Not available", "غير متاح")} />
                          <DetailsPopoverItem wide label={t("Recipe ID", "معرّف الوصفة")} value={row.id} />
                        </DetailsPopoverGrid>
                      </ViewDetailsPopover>
                      <TableActionButton label={t("Manage recipe versions", "إدارة إصدارات الوصفة")} onClick={() => openRecipe(row.id)}>
                        <Archive className="size-3" />
                      </TableActionButton>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {workspace.rows.length === 0 ? <TableEmptyRow colSpan={6} message={t("recipes.empty")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} onPageSizeChange={pagination.setPageSize} />
        </SectionCard>

        {workspace.selected ? (
          <SectionCard
            icon={Archive}
            title={workspace.selected.name}
            description={t("recipes.detailDescription")}
          >
            <MetricGrid columns={4}>
              <Metric icon={BookOpen} label={t("recipes.category")} value={workspace.selected.category} />
              <Metric icon={Star} label={t("recipes.primary")} value={workspace.selected.primaryRecipeFlag ? t("recipes.yes") : t("recipes.no")} tone={workspace.selected.primaryRecipeFlag ? "success" : "default"} />
              <Metric icon={Archive} label={t("recipes.versions")} value={String(workspace.selected.versions.length)} />
              <Metric icon={Eye} label={t("recipes.visibility")} value={workspace.selected.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")} />
              <Metric icon={BookOpen} label={t("recipes.currentBomLines")} value={currentVersion ? String(currentVersion.bomLines.length) : "0"} />
              <Metric icon={BookOpen} label={t("recipes.currentVersionNumber")} value={currentVersion ? `v${currentVersion.versionNumber}` : "-"} />
              <Metric icon={BookOpen} label={t("recipes.effectiveFrom")} value={currentVersion ? new Date(currentVersion.effectiveFrom).toLocaleDateString("en-GB") : "-"} />
              <Metric icon={BookOpen} label={t("recipes.effectiveTo")} value={currentVersion?.effectiveTo ? new Date(currentVersion.effectiveTo).toLocaleDateString("en-GB") : t("recipes.openEnded")} />
            </MetricGrid>
            {currentVersion?.isArchived ? (
              <div className="mt-4">
                <StatusBanner
                  tone="warning"
                  title={t("recipes.currentVersionArchived")}
                  description={t("recipes.currentVersionArchivedDescription")}
                />
              </div>
            ) : null}
            <div className="mt-5">
              <DataTableScroll>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="ps-4">{t("recipes.version")}</TableHead>
                      <TableHead>{t("recipes.effectiveFrom")}</TableHead>
                      <TableHead>{t("recipes.effectiveTo")}</TableHead>
                      <TableHead>{t("recipes.status")}</TableHead>
                      <TableHead className="min-w-96">{t("recipes.bomLines")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeVersions.map((version) => (
                      <TableRow key={version.id}>
                        <TableCell className="ps-4 font-mono text-xs">v{version.versionNumber}</TableCell>
                        <TableCell className="font-mono text-xs">{new Date(version.effectiveFrom).toLocaleDateString("en-GB")}</TableCell>
                        <TableCell className="font-mono text-xs">{version.effectiveTo ? new Date(version.effectiveTo).toLocaleDateString("en-GB") : "-"}</TableCell>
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
                                  <span className="font-mono text-muted-foreground">{t("recipes.cookingLossFactor")}: {formatFactor(line.cookingLossFactor)}</span>
                                  <span className="font-mono text-muted-foreground">{t("recipes.yieldAdjustmentFactor")}: {formatFactor(line.yieldAdjustmentFactor)}</span>
                                </div>
                              );
                            })}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {activeVersions.length === 0 ? <TableEmptyRow colSpan={5} message={t("recipes.noActiveVersions")} /> : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </div>
            {archivedVersions.length > 0 ? (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-semibold">{t("recipes.archivedVersions")}</h3>
                <DataTableScroll>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="ps-4">{t("recipes.version")}</TableHead>
                        <TableHead>{t("recipes.effectiveTo")}</TableHead>
                        <TableHead className="min-w-96">{t("recipes.bomLines")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {archivedVersions.map((version) => (
                        <TableRow key={version.id} className="opacity-75">
                          <TableCell className="ps-4 font-mono text-xs">v{version.versionNumber}</TableCell>
                          <TableCell className="font-mono text-xs">{version.effectiveTo ? new Date(version.effectiveTo).toLocaleDateString("en-GB") : "-"}</TableCell>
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
                                    <span className="font-mono text-muted-foreground">{t("recipes.cookingLossFactor")}: {formatFactor(line.cookingLossFactor)}</span>
                                    <span className="font-mono text-muted-foreground">{t("recipes.yieldAdjustmentFactor")}: {formatFactor(line.yieldAdjustmentFactor)}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </DataTableScroll>
              </div>
            ) : null}
            {workspace.versionDraft && versionErrors ? (
              <div className="mt-5 rounded-md border border-border/60 p-4">
                <h3 className="text-sm font-semibold">{t("recipes.newVersionTitle")}</h3>
                <p className="mb-3 text-xs text-muted-foreground">
                  {t("recipes.newVersionHint")}
                </p>
                <div className="mt-3 space-y-3">
                  {workspace.versionDraft.bomLines.map((line, index) => (
                    <div key={index} className="rounded-md border border-border/60 p-3">
                      <FormGrid columns={4}>
                        <FieldBlock label={t("recipes.ingredientSku")} required>
                          <Select value={line.ingredientItemId} onValueChange={(ingredientItemId) => workspace.updateVersionLine(index, { ingredientItemId })}>
                            <SelectTrigger
                              aria-label={t("recipes.ingredientSku")}
                              aria-invalid={Boolean(versionErrors.bomLines[index]?.ingredientItemId)}
                              aria-describedby={versionErrors.bomLines[index]?.ingredientItemId ? `version-bom-${index}-sku-error` : undefined}
                            >
                              <SelectValue placeholder={t("recipes.chooseSku")} />
                            </SelectTrigger>
                            <SelectContent>
                              {workspace.skus.map((sku) => (
                                <SelectItem key={sku.id} value={sku.id}>{sku.code} - {sku.nameEn}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FieldError id={`version-bom-${index}-sku-error`} message={versionErrors.bomLines[index]?.ingredientItemId} />
                        </FieldBlock>
                        <FieldBlock label={t("recipes.quantityPerUnit")} required>
                          <Input
                            type="number"
                            min="0"
                            step="0.001"
                            value={line.quantityPerUnit}
                            aria-invalid={Boolean(versionErrors.bomLines[index]?.quantityPerUnit)}
                            aria-describedby={versionErrors.bomLines[index]?.quantityPerUnit ? `version-bom-${index}-qty-error` : undefined}
                            onChange={(event) => workspace.updateVersionLine(index, { quantityPerUnit: event.target.value })}
                          />
                          <FieldError id={`version-bom-${index}-qty-error`} message={versionErrors.bomLines[index]?.quantityPerUnit} />
                        </FieldBlock>
                        <FieldBlock label={t("recipes.cookingLossFactor")} required>
                          <Input
                            type="number"
                            min="0"
                            max="1"
                            step="0.01"
                            value={line.cookingLossFactor}
                            aria-invalid={Boolean(versionErrors.bomLines[index]?.cookingLossFactor)}
                            aria-describedby={versionErrors.bomLines[index]?.cookingLossFactor ? `version-bom-${index}-loss-error` : undefined}
                            onChange={(event) => workspace.updateVersionLine(index, { cookingLossFactor: event.target.value })}
                          />
                          <FieldError id={`version-bom-${index}-loss-error`} message={versionErrors.bomLines[index]?.cookingLossFactor} />
                        </FieldBlock>
                        <FieldBlock label={t("recipes.yieldAdjustmentFactor")} required>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={line.yieldAdjustmentFactor}
                            aria-invalid={Boolean(versionErrors.bomLines[index]?.yieldAdjustmentFactor)}
                            aria-describedby={versionErrors.bomLines[index]?.yieldAdjustmentFactor ? `version-bom-${index}-yield-error` : undefined}
                            onChange={(event) => workspace.updateVersionLine(index, { yieldAdjustmentFactor: event.target.value })}
                          />
                          <FieldError id={`version-bom-${index}-yield-error`} message={versionErrors.bomLines[index]?.yieldAdjustmentFactor} />
                        </FieldBlock>
                      </FormGrid>
                      <div className="mt-2 flex justify-end">
                        <Button type="button" variant="outline" size="sm" onClick={() => workspace.removeVersionLine(index)} disabled={workspace.versionDraft?.bomLines.length === 1}>
                          <Trash2 className="size-3.5" />
                          {t("recipes.removeLine")}
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={workspace.addVersionLine}>
                    <Plus className="size-3.5" />
                    {t("recipes.addBomLine")}
                  </Button>
                </div>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" disabled={!versionValid || workspace.saving} onClick={() => void workspace.submitNewVersion()}>
                    <Plus className="size-3.5" />
                    {t("recipes.createVersion")}
                  </Button>
                  <Button size="sm" variant="outline" onClick={workspace.cancelNewVersion}>
                    {t("goodsReceipts.cancel")}
                  </Button>
                </div>
              </div>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" disabled={workspace.saving || Boolean(workspace.versionDraft)} onClick={workspace.startNewVersion}>
                <Plus className="size-3.5" />
                {t("recipes.newVersion")}
              </Button>
              {canSetPrimary ? (
                <Button size="sm" variant="outline" disabled={workspace.saving || workspace.selected.primaryRecipeFlag} onClick={() => void workspace.setPrimary()}>
                  <Star className="size-3.5" />
                  {t("recipes.setPrimary")}
                </Button>
              ) : null}
              <Button size="sm" variant="destructive" disabled={!workspace.selected.currentVersionId || workspace.saving || currentVersion?.isArchived} onClick={() => setArchiveOpen(true)}>
                <Archive className="size-3.5" />
                {t("recipes.archiveCurrentVersion")}
              </Button>
            </div>
          </SectionCard>
        ) : null}

        <ConfirmDialog
          open={archiveOpen}
          onOpenChange={setArchiveOpen}
          title={t("recipes.archiveCurrentVersion")}
          description={t("recipes.archiveDescription")}
          confirmLabel={t("recipes.archive")}
          cancelLabel={t("goodsReceipts.cancel")}
          variant="destructive"
          onConfirm={workspace.archiveCurrentVersion}
        />

        <UnsavedChangesGuard
          dirty={draftDirty && !workspace.saving}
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
