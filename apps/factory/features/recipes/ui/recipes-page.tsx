"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Archive, BookOpen, CheckCircle2, Eye, Plus, Star, Trash2 } from "lucide-react";
import { ProtectedRoute, useSession } from "@maharaja/auth";
import {
  Badge,
  Button,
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
} from "@/components";
import { toneBadge, useFactoryTranslation, usePagination } from "@/lib";
import { useRecipesWorkspace } from "../application/use-recipes-workspace";

function formatFactor(value: number) {
  return Number.isFinite(value) ? value.toFixed(3) : "-";
}

export function RecipesPage() {
  const { t, language } = useFactoryTranslation();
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

  const draftValid =
    workspace.draft.name.trim() &&
    workspace.draft.category.trim() &&
    Number(workspace.draft.cookingLossFactor) > 0 &&
    Number(workspace.draft.yieldAdjustmentFactor) > 0 &&
    workspace.draft.bomLines.some((line) => line.ingredientItemId && Number(line.quantityPerUnit) > 0);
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
          <StatusBanner tone="success" title={t("recipes.actionCompleted", "Recipe action completed")} description={workspace.actionMessage} />
        ) : null}

        <SectionCard
          icon={Plus}
          title={t("recipes.createTitle")}
          description={t("recipes.createDescription")}
        >
          <FormGrid columns={3}>
            <FieldBlock label={t("recipes.name")} required>
              <Input value={workspace.draft.name} onChange={(event) => workspace.updateDraft({ name: event.target.value })} />
            </FieldBlock>
            <FieldBlock label={t("recipes.category")} required>
              <Input value={workspace.draft.category} onChange={(event) => workspace.updateDraft({ category: event.target.value })} />
            </FieldBlock>
            <FieldBlock label={t("recipes.public")}>
              <div className="flex h-10 items-center gap-2">
                <Switch checked={workspace.draft.isPublic} onCheckedChange={(isPublic) => workspace.updateDraft({ isPublic })} />
                <span className="text-sm text-muted-foreground">{workspace.draft.isPublic ? t("recipes.publicYes") : t("recipes.publicNo")}</span>
              </div>
            </FieldBlock>
            <FieldBlock label={t("recipes.cookingLossFactor")} required>
              <Input type="number" min="0" step="0.01" value={workspace.draft.cookingLossFactor} onChange={(event) => workspace.updateDraft({ cookingLossFactor: event.target.value })} />
            </FieldBlock>
            <FieldBlock label={t("recipes.yieldAdjustmentFactor")} required>
              <Input type="number" min="0" step="0.01" value={workspace.draft.yieldAdjustmentFactor} onChange={(event) => workspace.updateDraft({ yieldAdjustmentFactor: event.target.value })} />
            </FieldBlock>
          </FormGrid>

          <div className="mt-4 space-y-3">
            {workspace.draft.bomLines.map((line, index) => (
              <FormGrid key={index} columns={3}>
                <FieldBlock label={t("recipes.ingredientSku")} required>
                  <Select value={line.ingredientItemId} onValueChange={(ingredientItemId) => workspace.updateLine(index, { ingredientItemId })}>
                    <SelectTrigger aria-label={t("recipes.ingredientSku")}>
                      <SelectValue placeholder={t("recipes.chooseSku")} />
                    </SelectTrigger>
                    <SelectContent>
                      {workspace.skus.map((sku) => (
                        <SelectItem key={sku.id} value={sku.id}>{sku.code} - {sku.nameEn}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldBlock>
                <FieldBlock label={t("recipes.quantityPerUnit")} required>
                  <Input type="number" min="0" step="0.001" value={line.quantityPerUnit} onChange={(event) => workspace.updateLine(index, { quantityPerUnit: event.target.value })} />
                </FieldBlock>
                <div className="flex items-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => workspace.removeLine(index)} disabled={workspace.draft.bomLines.length === 1}>
                    <Trash2 className="size-3.5" />
                    {t("recipes.removeLine")}
                  </Button>
                </div>
              </FormGrid>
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
                  <TableRow
                    key={row.id}
                    tabIndex={0}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    onClick={() => openRecipe(row.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openRecipe(row.id);
                      }
                    }}
                  >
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
                      <TableActionButton label={t("recipes.view")} onClick={(event) => {
                        event.stopPropagation();
                        openRecipe(row.id);
                      }}>
                        <Eye className="size-3" />
                      </TableActionButton>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {workspace.rows.length === 0 ? <TableEmptyRow colSpan={6} message={t("recipes.empty")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
          <TablePagination page={pagination.page} totalPages={pagination.totalPages} totalItems={pagination.totalItems} pageSize={pagination.pageSize} onPageChange={pagination.setPage} />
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
              <Metric icon={BookOpen} label={t("recipes.cookingLossFactor")} value={currentVersion ? formatFactor(currentVersion.cookingLossFactor) : "-"} />
              <Metric icon={BookOpen} label={t("recipes.yieldAdjustmentFactor")} value={currentVersion ? formatFactor(currentVersion.yieldAdjustmentFactor) : "-"} />
              <Metric icon={BookOpen} label={t("recipes.currentBomLines", "Current BOM lines")} value={currentVersion ? String(currentVersion.bomLines.length) : "0"} />
            </MetricGrid>
            {currentVersion?.isArchived ? (
              <div className="mt-4">
                <StatusBanner
                  tone="warning"
                  title={t("recipes.currentVersionArchived", "Current version is archived")}
                  description={t("recipes.currentVersionArchivedDescription", "This recipe has no usable current version for new production until a new version is added. The archived BOM remains visible for history.")}
                />
              </div>
            ) : null}
            <div className="mt-5">
              <DataTableScroll>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="ps-4">{t("recipes.version", "Version")}</TableHead>
                      <TableHead>{t("recipes.cookingLossFactor")}</TableHead>
                      <TableHead>{t("recipes.yieldAdjustmentFactor")}</TableHead>
                      <TableHead>{t("recipes.effectiveFrom", "Effective from")}</TableHead>
                      <TableHead>{t("recipes.status", "Status")}</TableHead>
                      <TableHead className="min-w-96">{t("recipes.bomLines", "BOM lines")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeVersions.map((version) => (
                      <TableRow key={version.id}>
                        <TableCell className="ps-4 font-mono text-xs">v{version.versionNumber}</TableCell>
                        <TableCell className="font-mono text-xs">{formatFactor(version.cookingLossFactor)}</TableCell>
                        <TableCell className="font-mono text-xs">{formatFactor(version.yieldAdjustmentFactor)}</TableCell>
                        <TableCell className="font-mono text-xs">{new Date(version.effectiveFrom).toLocaleDateString("en-GB")}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={toneBadge[version.isArchived ? "default" : "success"]}>
                            {version.isArchived ? t("recipes.archived", "Archived") : t("recipes.active", "Active")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1.5">
                            {version.bomLines.length === 0 ? (
                              <span className="text-xs text-muted-foreground">{t("recipes.noBomLines", "No BOM lines")}</span>
                            ) : version.bomLines.map((line) => {
                              const sku = skuById.get(line.ingredientItemId);
                              return (
                                <div key={line.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                  <span className="font-medium">{sku ? `${sku.code} - ${sku.nameEn}` : line.ingredientItemId}</span>
                                  <span className="font-mono text-muted-foreground">{formatFactor(line.quantityPerUnit)} {t("recipes.perUnit", "per unit")}</span>
                                </div>
                              );
                            })}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {activeVersions.length === 0 ? <TableEmptyRow colSpan={6} message={t("recipes.noActiveVersions", "No active recipe versions found.")} /> : null}
                  </TableBody>
                </Table>
              </DataTableScroll>
            </div>
            {archivedVersions.length > 0 ? (
              <div className="mt-5">
                <h3 className="mb-2 text-sm font-semibold">{t("recipes.archivedVersions", "Archived versions")}</h3>
                <DataTableScroll>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="ps-4">{t("recipes.version", "Version")}</TableHead>
                        <TableHead>{t("recipes.cookingLossFactor")}</TableHead>
                        <TableHead>{t("recipes.yieldAdjustmentFactor")}</TableHead>
                        <TableHead>{t("recipes.effectiveTo", "Archived at")}</TableHead>
                        <TableHead className="min-w-96">{t("recipes.bomLines", "BOM lines")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {archivedVersions.map((version) => (
                        <TableRow key={version.id} className="opacity-75">
                          <TableCell className="ps-4 font-mono text-xs">v{version.versionNumber}</TableCell>
                          <TableCell className="font-mono text-xs">{formatFactor(version.cookingLossFactor)}</TableCell>
                          <TableCell className="font-mono text-xs">{formatFactor(version.yieldAdjustmentFactor)}</TableCell>
                          <TableCell className="font-mono text-xs">{version.effectiveTo ? new Date(version.effectiveTo).toLocaleDateString("en-GB") : "-"}</TableCell>
                          <TableCell>
                            <div className="space-y-1.5">
                              {version.bomLines.length === 0 ? (
                                <span className="text-xs text-muted-foreground">{t("recipes.noBomLines", "No BOM lines")}</span>
                              ) : version.bomLines.map((line) => {
                                const sku = skuById.get(line.ingredientItemId);
                                return (
                                  <div key={line.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                    <span className="font-medium">{sku ? `${sku.code} - ${sku.nameEn}` : line.ingredientItemId}</span>
                                    <span className="font-mono text-muted-foreground">{formatFactor(line.quantityPerUnit)} {t("recipes.perUnit", "per unit")}</span>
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
            <div className="mt-4 flex flex-wrap gap-2">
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
      </PageContainer>
    </ProtectedRoute>
  );
}
