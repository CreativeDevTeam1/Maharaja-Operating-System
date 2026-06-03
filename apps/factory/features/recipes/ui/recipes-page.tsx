"use client";

import { useState } from "react";
import { Archive, BookOpen, CheckCircle2, Eye, Plus, Star, Trash2 } from "lucide-react";
import { ProtectedRoute } from "@maharaja/auth";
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
  TableEmptyRow,
} from "@/components";
import { toneBadge, useFactoryTranslation } from "@/lib";
import { useRecipesWorkspace } from "../application/use-recipes-workspace";

export function RecipesPage() {
  const { t } = useFactoryTranslation();
  const workspace = useRecipesWorkspace();
  const [archiveOpen, setArchiveOpen] = useState(false);

  if (workspace.status === "loading") {
    return (
      <ProtectedRoute check={{ anyOf: ["factory.gm.read", "factory.kitchen.read"] }}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (workspace.status === "error") {
    return (
      <ProtectedRoute check={{ anyOf: ["factory.gm.read", "factory.kitchen.read"] }}>
        <PageError title={t("recipes.loadFailed", "Recipes could not be loaded")} message={workspace.error} />
      </ProtectedRoute>
    );
  }

  const draftValid =
    workspace.draft.name.trim() &&
    workspace.draft.category.trim() &&
    Number(workspace.draft.cookingLossFactor) > 0 &&
    Number(workspace.draft.yieldAdjustmentFactor) > 0 &&
    workspace.draft.bomLines.some((line) => line.ingredientItemId && Number(line.quantityPerUnit) > 0);

  return (
    <ProtectedRoute check={{ anyOf: ["factory.gm.read", "factory.kitchen.read"] }}>
      <PageContainer>
        <PageHeader
          icon={BookOpen}
          iconTone="info"
          title={t("recipes.title", "Recipes")}
          description={t("recipes.description", "Manage recipe masters, version history, BOM lines, and public visibility.")}
          actions={
            <Button size="sm" disabled={!draftValid || workspace.saving} onClick={() => void workspace.createRecipe()}>
              <Plus className="size-3.5" />
              {t("recipes.create", "Create recipe")}
            </Button>
          }
        />

        {workspace.actionError ? (
          <StatusBanner tone="danger" title={t("recipes.actionFailed", "Recipe action failed")} description={workspace.actionError} />
        ) : null}

        <SectionCard
          icon={Plus}
          title={t("recipes.createTitle", "Create Recipe")}
          description={t("recipes.createDescription", "Create the recipe master and its first BOM version.")}
        >
          <FormGrid columns={3}>
            <FieldBlock label={t("recipes.name", "Name")} required>
              <Input value={workspace.draft.name} onChange={(event) => workspace.updateDraft({ name: event.target.value })} />
            </FieldBlock>
            <FieldBlock label={t("recipes.category", "Category")} required>
              <Input value={workspace.draft.category} onChange={(event) => workspace.updateDraft({ category: event.target.value })} />
            </FieldBlock>
            <FieldBlock label={t("recipes.public", "Public")}>
              <div className="flex h-10 items-center gap-2">
                <Switch checked={workspace.draft.isPublic} onCheckedChange={(isPublic) => workspace.updateDraft({ isPublic })} />
                <span className="text-sm text-muted-foreground">{workspace.draft.isPublic ? t("recipes.publicYes", "Visible") : t("recipes.publicNo", "Private")}</span>
              </div>
            </FieldBlock>
            <FieldBlock label={t("recipes.cookingLossFactor", "Cooking loss factor")} required>
              <Input type="number" min="0" step="0.01" value={workspace.draft.cookingLossFactor} onChange={(event) => workspace.updateDraft({ cookingLossFactor: event.target.value })} />
            </FieldBlock>
            <FieldBlock label={t("recipes.yieldAdjustmentFactor", "Yield adjustment factor")} required>
              <Input type="number" min="0" step="0.01" value={workspace.draft.yieldAdjustmentFactor} onChange={(event) => workspace.updateDraft({ yieldAdjustmentFactor: event.target.value })} />
            </FieldBlock>
          </FormGrid>

          <div className="mt-4 space-y-3">
            {workspace.draft.bomLines.map((line, index) => (
              <FormGrid key={index} columns={3}>
                <FieldBlock label={t("recipes.ingredientSku", "Ingredient SKU")} required>
                  <Select value={line.ingredientItemId} onValueChange={(ingredientItemId) => workspace.updateLine(index, { ingredientItemId })}>
                    <SelectTrigger aria-label={t("recipes.ingredientSku", "Ingredient SKU")}>
                      <SelectValue placeholder={t("recipes.chooseSku", "Choose SKU")} />
                    </SelectTrigger>
                    <SelectContent>
                      {workspace.skus.map((sku) => (
                        <SelectItem key={sku.id} value={sku.id}>{sku.code} - {sku.nameEn}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FieldBlock>
                <FieldBlock label={t("recipes.quantityPerUnit", "Quantity per unit")} required>
                  <Input type="number" min="0" step="0.001" value={line.quantityPerUnit} onChange={(event) => workspace.updateLine(index, { quantityPerUnit: event.target.value })} />
                </FieldBlock>
                <div className="flex items-end">
                  <Button type="button" variant="outline" size="sm" onClick={() => workspace.removeLine(index)} disabled={workspace.draft.bomLines.length === 1}>
                    <Trash2 className="size-3.5" />
                    {t("recipes.removeLine", "Remove line")}
                  </Button>
                </div>
              </FormGrid>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={workspace.addLine}>
              <Plus className="size-3.5" />
              {t("recipes.addBomLine", "Add BOM line")}
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          icon={BookOpen}
          title={t("recipes.listTitle", "Recipe List")}
          description={t("recipes.listDescription", "Open a recipe to inspect its full version history.")}
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-4">{t("recipes.name", "Name")}</TableHead>
                  <TableHead>{t("recipes.category", "Category")}</TableHead>
                  <TableHead>{t("recipes.versionCount", "Versions")}</TableHead>
                  <TableHead>{t("recipes.visibility", "Visibility")}</TableHead>
                  <TableHead>{t("recipes.primary", "Primary")}</TableHead>
                  <StickyActionsHead minWidth="8rem">{t("recipes.actions", "Actions")}</StickyActionsHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {workspace.rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="ps-4 font-medium">{row.name}</TableCell>
                    <TableCell>{row.category}</TableCell>
                    <TableCell className="font-mono text-xs">{row.versionCount}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={toneBadge[row.isPublic ? "success" : "default"]}>
                        {row.isPublic ? t("recipes.publicYes", "Visible") : t("recipes.publicNo", "Private")}
                      </Badge>
                    </TableCell>
                    <TableCell>{row.primaryRecipeFlag ? <CheckCircle2 className="size-4 text-success" /> : "-"}</TableCell>
                    <StickyActionsCell>
                      <Button size="xs" variant="outline" onClick={() => void workspace.selectRecipe(row.id)}>
                        <Eye className="size-3" />
                        {t("recipes.view", "View")}
                      </Button>
                    </StickyActionsCell>
                  </TableRow>
                ))}
                {workspace.rows.length === 0 ? <TableEmptyRow colSpan={6} message={t("recipes.empty", "No recipes found.")} /> : null}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        {workspace.selected ? (
          <SectionCard
            icon={Archive}
            title={workspace.selected.name}
            description={t("recipes.detailDescription", "Current version, BOM lines, and governance actions.")}
          >
            <MetricGrid columns={4}>
              <Metric icon={BookOpen} label={t("recipes.category", "Category")} value={workspace.selected.category} />
              <Metric icon={Star} label={t("recipes.primary", "Primary")} value={workspace.selected.primaryRecipeFlag ? t("recipes.yes", "Yes") : t("recipes.no", "No")} tone={workspace.selected.primaryRecipeFlag ? "success" : "default"} />
              <Metric icon={Archive} label={t("recipes.versions", "Versions")} value={String(workspace.selected.versions.length)} />
              <Metric icon={Eye} label={t("recipes.visibility", "Visibility")} value={workspace.selected.isPublic ? t("recipes.publicYes", "Visible") : t("recipes.publicNo", "Private")} />
            </MetricGrid>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => void workspace.setPrimary()}>
                <Star className="size-3.5" />
                {t("recipes.setPrimary", "Set primary")}
              </Button>
              <Button size="sm" variant="destructive" disabled={!workspace.selected.currentVersionId} onClick={() => setArchiveOpen(true)}>
                <Archive className="size-3.5" />
                {t("recipes.archiveCurrentVersion", "Archive current version")}
              </Button>
            </div>
          </SectionCard>
        ) : null}

        <ConfirmDialog
          open={archiveOpen}
          onOpenChange={setArchiveOpen}
          title={t("recipes.archiveCurrentVersion", "Archive current version")}
          description={t("recipes.archiveDescription", "Archive the current version for this recipe?")}
          confirmLabel={t("recipes.archive", "Archive")}
          cancelLabel={t("goodsReceipts.cancel")}
          variant="destructive"
          onConfirm={workspace.archiveCurrentVersion}
        />
      </PageContainer>
    </ProtectedRoute>
  );
}
