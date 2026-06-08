"use client";

import { AlertTriangle, Boxes, CalendarClock, MapPin, PackageSearch, ShieldCheck, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ProtectedRoute } from "@maharaja/auth";
import type { PermissionCheck } from "@maharaja/auth";
import {
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
  StatusBanner,
} from "@/components";
import { formatMoney, formatNumber, toneBadge, useFactoryTranslation, type Tone } from "@/lib";
import { Badge } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useInventoryWorkspace } from "../application/use-inventory-workspace";
import { pickLanguage, type CurrentStockItem, type LanguageCode } from "../domain/types";
import { CurrentStockSection } from "./sections/current-stock";

const inventoryDataAccess: PermissionCheck = { roles: ["general_manager", "inventory_manager", "kitchen_manager"] };

function totalQuantity(rows: CurrentStockItem[]) {
  return rows.reduce((total, row) => total + row.quantityG, 0);
}

function formatQuantityG(value: number) {
  if (!Number.isFinite(value)) return "0 g";
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} kg`;
  }
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} g`;
}

function StockSignal({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: Tone }) {
  return (
    <div className="rounded-md border border-border/60 bg-background p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{label}</p>
          <p className="text-xs text-muted-foreground">{detail}</p>
        </div>
        <Badge variant="outline" className={cn("shrink-0", toneBadge[tone])}>
          {value}
        </Badge>
      </div>
    </div>
  );
}

function InventoryHealthMetric({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone: Tone;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-border/60 bg-muted/30 p-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate text-sm font-medium">{label}</span>
      </div>
      <Badge variant="outline" className={cn("shrink-0", toneBadge[tone])}>
        {value}
      </Badge>
    </div>
  );
}

function InventoryHealthGroup({
  title,
  description,
  count,
  tone,
  children,
}: {
  title: string;
  description: string;
  count: string;
  tone: Tone;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-3 border-border/70 md:border-s md:ps-4 md:first:border-s-0 md:first:ps-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        <Badge variant="outline" className={cn("shrink-0", toneBadge[tone])}>
          {count}
        </Badge>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export function InventoryDataPage() {
  const { t, language } = useFactoryTranslation();
  const state = useInventoryWorkspace();
  const lang: LanguageCode = language === "ar" ? "ar" : "en";

  if (state.status === "loading") {
    return (
      <ProtectedRoute check={inventoryDataAccess}>
        <PageLoading variant="table" />
      </ProtectedRoute>
    );
  }

  if (state.status === "error") {
    return (
      <ProtectedRoute check={inventoryDataAccess}>
        <PageError title={t("inventoryData.couldNotLoad")} message={state.error} />
      </ProtectedRoute>
    );
  }

  const { currentStock, alerts } = state.data;
  const stockValue = currentStock.reduce((total, row) => total + row.stockValue, 0);
  const skuCount = new Set(currentStock.map((row) => row.skuId)).size;
  const locationCount = new Set(currentStock.map((row) => row.locationId)).size;
  const hasRisk = alerts.lowStock.length > 0 || alerts.expiry.length > 0 || alerts.wacSpikes.length > 0;

  return (
    <ProtectedRoute check={inventoryDataAccess}>
      <PageContainer spacing="loose">
        <PageHeader
          icon={Boxes}
          iconTone="primary"
          title={t("inventoryData.title")}
          description={t("inventoryData.description")}
        />

        <StatusBanner
          tone={hasRisk ? "warning" : "success"}
          title={hasRisk ? t("inventoryData.riskTitle") : t("inventoryData.clearTitle")}
          description={hasRisk ? t("inventoryData.riskDescription") : t("inventoryData.clearDescription")}
        />

        <MiniKpiGrid columns={4}>
          <MiniKpi
            icon={PackageSearch}
            label={t("inventoryData.totalSkus")}
            value={formatNumber(skuCount)}
            sub={t("inventoryData.totalSkusSub")}
            tone="info"
          />
          <MiniKpi
            icon={Boxes}
            label={t("inventoryData.totalQuantity")}
            value={formatQuantityG(totalQuantity(currentStock))}
            sub={t("inventoryData.totalQuantitySub")}
            tone="default"
          />
          <MiniKpi
            icon={MapPin}
            label={t("inventoryData.locations")}
            value={formatNumber(locationCount)}
            sub={t("inventoryData.locationsSub")}
            tone="default"
          />
          <MiniKpi
            icon={TrendingUp}
            label={t("inventoryData.stockValue")}
            value={formatMoney(stockValue)}
            sub={t("inventoryData.stockValueSub")}
            tone="info"
          />
        </MiniKpiGrid>

        <SectionCard
          icon={ShieldCheck}
          title={t("inventoryData.inventoryHealth")}
          description={t("inventoryData.inventoryHealthDescription")}
          contentClassName="space-y-5"
        >
          <div className="grid gap-3 md:grid-cols-3">
            <InventoryHealthMetric
              icon={AlertTriangle}
              label={t("inventory.lowStock")}
              value={formatNumber(alerts.lowStock.length)}
              tone={alerts.lowStock.length > 0 ? "warning" : "success"}
            />
            <InventoryHealthMetric
              icon={CalendarClock}
              label={t("inventory.expiryAlerts")}
              value={formatNumber(alerts.expiry.length)}
              tone={alerts.expiry.length > 0 ? "danger" : "success"}
            />
            <InventoryHealthMetric
              icon={TrendingUp}
              label={t("inventory.wacPriceSpikes")}
              value={formatNumber(alerts.wacSpikes.length)}
              tone={alerts.wacSpikes.length > 0 ? "warning" : "success"}
            />
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <InventoryHealthGroup
              title={t("inventoryData.lowStockItems")}
              description={t("inventoryData.lowStockItemsDescription")}
              count={formatNumber(alerts.lowStock.length)}
              tone={alerts.lowStock.length > 0 ? "warning" : "success"}
            >
              {alerts.lowStock.slice(0, 4).map((item) => (
                <StockSignal
                  key={`${item.name.en}-${item.value}`}
                  label={pickLanguage(item.name, lang)}
                  value={item.value}
                  detail={t("inventoryData.reorderPoint", { reorder: item.reorder })}
                  tone="warning"
                />
              ))}
              {alerts.lowStock.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("inventoryData.noLowStockItems")}</p>
              ) : null}
            </InventoryHealthGroup>

            <InventoryHealthGroup
              title={t("inventoryData.expiryAndWac")}
              description={t("inventoryData.expiryAndWacDescription")}
              count={formatNumber(alerts.expiry.length + alerts.wacSpikes.length)}
              tone={alerts.expiry.length > 0 ? "danger" : alerts.wacSpikes.length > 0 ? "warning" : "success"}
            >
              {alerts.expiry.slice(0, 2).map((item) => (
                <StockSignal
                  key={`${item.name.en}-${item.units}`}
                  label={pickLanguage(item.name, lang)}
                  value={pickLanguage(item.remaining, lang)}
                  detail={item.units}
                  tone={item.tone}
                />
              ))}
              {alerts.wacSpikes.slice(0, 2).map((item) => (
                <StockSignal
                  key={`${item.name.en}-${item.delta}`}
                  label={pickLanguage(item.name, lang)}
                  value={item.delta}
                  detail={t("inventoryData.previousWac", { previous: item.previousWac })}
                  tone="warning"
                />
              ))}
              {alerts.expiry.length === 0 && alerts.wacSpikes.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("inventoryData.noExpiryOrWacItems")}</p>
              ) : null}
            </InventoryHealthGroup>

            <InventoryHealthGroup
              title={t("inventoryData.stockSignals")}
              description={t("inventoryData.stockSignalsDescription")}
              count={formatNumber(alerts.lowStock.length + alerts.expiry.length + alerts.wacSpikes.length)}
              tone={hasRisk ? "warning" : "success"}
            >
              <StockSignal
                label={t("inventory.lowStock")}
                value={formatNumber(alerts.lowStock.length)}
                detail={t("inventoryData.lowStockDetail")}
                tone={alerts.lowStock.length > 0 ? "warning" : "success"}
              />
              <StockSignal
                label={t("inventory.expiryAlerts")}
                value={formatNumber(alerts.expiry.length)}
                detail={t("inventoryData.expiryDetail")}
                tone={alerts.expiry.length > 0 ? "danger" : "success"}
              />
              <StockSignal
                label={t("inventory.wacPriceSpikes")}
                value={formatNumber(alerts.wacSpikes.length)}
                detail={t("inventoryData.wacDetail")}
                tone={alerts.wacSpikes.length > 0 ? "warning" : "success"}
              />
            </InventoryHealthGroup>
          </div>
        </SectionCard>

        <CurrentStockSection rows={currentStock} language={lang} />
      </PageContainer>
    </ProtectedRoute>
  );
}
