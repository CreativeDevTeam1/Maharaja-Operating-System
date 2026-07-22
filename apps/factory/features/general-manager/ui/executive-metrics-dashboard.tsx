"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Label,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  BadgeCheck,
  CircleDollarSign,
  Factory,
  ShieldCheck,
} from "lucide-react";
import {
  Badge,
  ChartCard,
  ChartContainer,
  ChartDataTable,
  ChartLegend,
  ChartLegendContent,
  ChartReportingWindowSelect,
  ChartTooltip,
  ChartTooltipContent,
  KpiCard,
  KpiCardGrid,
  chartColorPreset,
  type ChartConfig,
  useChartDirection,
  useChartMotion,
} from "@maharaja/ui";
import { useFactoryTranslation } from "@/lib";
import type { GmAnalytics, GmAnalyticsPoint } from "../domain/types";

const performanceConfig = {
  approvalSla: { label: "Approval SLA", color: chartColorPreset.semantic.primary },
  kitchenFulfillment: { label: "Kitchen fulfillment", color: chartColorPreset.semantic.info },
  deliveryClosure: { label: "Delivery closure", color: chartColorPreset.semantic.success },
} satisfies ChartConfig;

const productionConfig = {
  productionActualKg: { label: "Actual output", color: chartColorPreset.semantic.primary },
  productionPlanKg: { label: "Production plan", color: chartColorPreset.semantic.neutral },
} satisfies ChartConfig;

const inventoryConfig = {
  value: { label: "Inventory value", color: chartColorPreset.semantic.info },
  atRiskValue: { label: "At-risk value", color: chartColorPreset.semantic.warning },
} satisfies ChartConfig;

const approvalConfig = {
  Approved: { label: "Approved", color: chartColorPreset.semantic.success },
  Pending: { label: "Pending", color: chartColorPreset.semantic.warning },
  Rejected: { label: "Rejected", color: chartColorPreset.semantic.destructive },
  Escalated: { label: "Escalated", color: chartColorPreset.semantic.info },
} satisfies ChartConfig;

const financeConfig = {
  health: { label: "Export health", color: chartColorPreset.semantic.success },
} satisfies ChartConfig;

const performanceAreaConfig = {
  actual: { label: "Actual", color: chartColorPreset.semantic.primary },
  target: { label: "Target", color: chartColorPreset.semantic.neutral },
} satisfies ChartConfig;

const ordersConfig = {
  ordersCompleted: { label: "Completed", color: chartColorPreset.semantic.success },
  ordersDelayed: { label: "Delayed", color: chartColorPreset.semantic.destructive },
} satisfies ChartConfig;

const analyticsChartIds = [
  "operational",
  "production",
  "inventory",
  "approvals",
  "finance",
  "performance",
  "orders",
] as const;

type AnalyticsChartId = (typeof analyticsChartIds)[number];
type ReportingWindow = "4" | "8" | "12";

const defaultReportingWindows = Object.fromEntries(
  analyticsChartIds.map((chartId) => [chartId, "8"]),
) as Record<AnalyticsChartId, ReportingWindow>;

type ExecutiveMetricsDashboardProps = {
  analytics: GmAnalytics;
  generatedAt: string;
};

function delta(current: number, previous: number) {
  return current - previous;
}

function formatSigned(value: number, suffix = "") {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toLocaleString()}${suffix}`;
}

export function ExecutiveMetricsDashboard({ analytics, generatedAt }: ExecutiveMetricsDashboardProps) {
  const { language, t } = useFactoryTranslation();
  const { reversed, yAxisOrientation } = useChartDirection();
  const motion = useChartMotion();
  const [reportingWindows, setReportingWindows] = React.useState(defaultReportingWindows);
  const current = analytics.periods.at(-1);
  const previous = analytics.periods.at(-2) ?? current;
  const locale = language === "ar" ? "ar-EG" : "en-EG";

  const formatPeriod = React.useCallback(
    (value: string) => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(new Date(`${value}T00:00:00`)),
    [locale],
  );
  const formatInventoryValue = React.useCallback(
    (value: number) => new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value),
    [locale],
  );
  const reportingWindowOptions = React.useMemo(() => ([
    { value: "4", label: t("executiveMetrics.lastWeeks", { count: 4 }) },
    { value: "8", label: t("executiveMetrics.lastWeeks", { count: 8 }) },
    { value: "12", label: t("executiveMetrics.lastWeeks", { count: 12 }) },
  ]), [t]);
  const periodsFor = React.useCallback(
    (chartId: AnalyticsChartId) => analytics.periods.slice(-Number(reportingWindows[chartId])),
    [analytics.periods, reportingWindows],
  );
  const updateReportingWindow = React.useCallback((chartId: AnalyticsChartId, value: string) => {
    if (value !== "4" && value !== "8" && value !== "12") return;
    setReportingWindows((currentWindows) => ({ ...currentWindows, [chartId]: value }));
  }, []);
  const reportingWindowSelect = React.useCallback((chartId: AnalyticsChartId, chartTitle: string) => (
    <ChartReportingWindowSelect
      value={reportingWindows[chartId]}
      onValueChange={(value) => updateReportingWindow(chartId, value)}
      options={reportingWindowOptions}
      ariaLabel={t("executiveMetrics.reportingWindowFor", { chart: chartTitle })}
      testId={`${chartId}-reporting-window`}
    />
  ), [reportingWindowOptions, reportingWindows, t, updateReportingWindow]);
  const performanceChartConfig = React.useMemo(() => ({
    approvalSla: { ...performanceConfig.approvalSla, label: t("executiveMetrics.approvalSla") },
    kitchenFulfillment: { ...performanceConfig.kitchenFulfillment, label: t("executiveMetrics.kitchenFulfillment") },
    deliveryClosure: { ...performanceConfig.deliveryClosure, label: t("executiveMetrics.deliveryClosure") },
  } satisfies ChartConfig), [t]);
  const productionChartConfig = React.useMemo(() => ({
    productionActualKg: { ...productionConfig.productionActualKg, label: t("executiveMetrics.actual") },
    productionPlanKg: { ...productionConfig.productionPlanKg, label: t("executiveMetrics.target") },
  } satisfies ChartConfig), [t]);
  const inventoryChartConfig = React.useMemo(() => ({
    value: { ...inventoryConfig.value, label: t("executiveMetrics.inventoryValue") },
    atRiskValue: { ...inventoryConfig.atRiskValue, label: t("executiveMetrics.atRiskValue") },
  } satisfies ChartConfig), [t]);
  const approvalChartConfig = React.useMemo(() => ({
    Approved: { ...approvalConfig.Approved, label: t("generalManager.approvalStatus.approved") },
    Pending: { ...approvalConfig.Pending, label: t("generalManager.approvalStatus.pending") },
    Rejected: { ...approvalConfig.Rejected, label: t("generalManager.approvalStatus.rejected") },
    Escalated: { ...approvalConfig.Escalated, label: t("generalManager.approvalStatus.escalated") },
  } satisfies ChartConfig), [t]);
  const financeChartConfig = React.useMemo(() => ({
    health: { ...financeConfig.health, label: t("executiveMetrics.financeExportHealth") },
  } satisfies ChartConfig), [t]);
  const areaChartConfig = React.useMemo(() => ({
    actual: { ...performanceAreaConfig.actual, label: t("executiveMetrics.actual") },
    target: { ...performanceAreaConfig.target, label: t("executiveMetrics.target") },
  } satisfies ChartConfig), [t]);
  const orderChartConfig = React.useMemo(() => ({
    ordersCompleted: { ...ordersConfig.ordersCompleted, label: t("executiveMetrics.completed") },
    ordersDelayed: { ...ordersConfig.ordersDelayed, label: t("executiveMetrics.delayed") },
  } satisfies ChartConfig), [t]);
  const inventoryRows = React.useMemo(() => analytics.inventoryByLocation.map((item) => ({
    ...item,
    location: t(`executiveMetrics.location.${item.location.replaceAll(" ", "").replace(/^./, (value) => value.toLowerCase())}`),
  })), [analytics.inventoryByLocation, t]);
  const performanceRows = React.useMemo(() => analytics.performanceByArea.map((item) => ({
    ...item,
    area: t(`executiveMetrics.area.${item.area.toLowerCase()}`),
  })), [analytics.performanceByArea, t]);
  const operationalPeriods = periodsFor("operational");
  const productionPeriods = periodsFor("production");
  const financePeriods = periodsFor("finance");
  const orderPeriods = periodsFor("orders");

  if (!current || !previous) {
    return (
      <ChartCard
        title={t("executiveMetrics.noDataTitle")}
        description={t("executiveMetrics.noDataDescription")}
        state="empty"
        stateTitle={t("executiveMetrics.noDataTitle")}
        stateDescription={t("executiveMetrics.noDataDescription")}
      />
    );
  }

  const approvalDelta = delta(current.approvalSla, previous.approvalSla);
  const inventoryDelta = delta(current.inventoryValue, previous.inventoryValue);
  const productionDelta = delta(current.productionActualKg, previous.productionActualKg);
  const orderRate = Math.round((current.ordersCompleted / Math.max(1, current.ordersCompleted + current.ordersDelayed)) * 100);
  const previousOrderRate = Math.round((previous.ordersCompleted / Math.max(1, previous.ordersCompleted + previous.ordersDelayed)) * 100);
  const approvalTotal = analytics.approvalStatus.reduce((sum, item) => sum + item.count, 0);
  const approvalPie = analytics.approvalStatus.map((item) => ({
    ...item,
    fill: `var(--color-${item.status})`,
  }));
  const financeWindowValue = Math.round(
    financePeriods.reduce((sum, period) => sum + period.financeExportHealth, 0) /
      Math.max(1, financePeriods.length),
  );
  const financeData = [{ name: "health", value: financeWindowValue, fill: "var(--color-health)" }];

  return (
    <div className="space-y-4 sm:space-y-5" data-testid="executive-metrics-dashboard">
      <p className="text-xs text-muted-foreground">
        {t("executiveMetrics.liveDataAsOf", { timestamp: generatedAt })}
      </p>

      <KpiCardGrid columns={4}>
        <KpiCard
          icon={ShieldCheck}
          label={t("executiveMetrics.approvalSla")}
          value={`${current.approvalSla}%`}
          sub={t("executiveMetrics.targetValue", { value: "95%" })}
          tone={current.approvalSla >= 95 ? "success" : "warning"}
          trend={{
            value: formatSigned(approvalDelta, "%"),
            direction: approvalDelta > 0 ? "up" : approvalDelta < 0 ? "down" : "flat",
            sentiment: approvalDelta >= 0 ? "success" : "danger",
            label: t("executiveMetrics.vsPriorWeek"),
            accessibleLabel: t("executiveMetrics.changeAccessible", { value: formatSigned(approvalDelta, " percent") }),
          }}
        />
        <KpiCard
          icon={CircleDollarSign}
          label={t("executiveMetrics.inventoryValue")}
          value={formatInventoryValue(current.inventoryValue)}
          sub={t("executiveMetrics.inventoryExceptions", { count: current.inventoryExceptions })}
          tone={current.inventoryExceptions <= 6 ? "success" : "warning"}
          trend={{
            value: formatInventoryValue(Math.abs(inventoryDelta)),
            direction: inventoryDelta > 0 ? "up" : inventoryDelta < 0 ? "down" : "flat",
            sentiment: "info",
            label: t("executiveMetrics.vsPriorWeek"),
          }}
        />
        <KpiCard
          icon={Factory}
          label={t("executiveMetrics.productionOutput")}
          value={`${current.productionActualKg.toLocaleString(locale)} kg`}
          sub={t("executiveMetrics.planValue", { value: `${current.productionPlanKg.toLocaleString(locale)} kg` })}
          tone={current.productionActualKg >= current.productionPlanKg ? "success" : "warning"}
          trend={{
            value: `${Math.abs(productionDelta).toLocaleString(locale)} kg`,
            direction: productionDelta > 0 ? "up" : productionDelta < 0 ? "down" : "flat",
            sentiment: productionDelta >= 0 ? "success" : "danger",
            label: t("executiveMetrics.vsPriorWeek"),
          }}
        />
        <KpiCard
          icon={BadgeCheck}
          label={t("executiveMetrics.orderPerformance")}
          value={`${orderRate}%`}
          sub={t("executiveMetrics.completedAndDelayed", { completed: current.ordersCompleted, delayed: current.ordersDelayed })}
          tone={orderRate >= 95 ? "success" : "warning"}
          trend={{
            value: formatSigned(orderRate - previousOrderRate, "%"),
            direction: orderRate > previousOrderRate ? "up" : orderRate < previousOrderRate ? "down" : "flat",
            sentiment: orderRate >= previousOrderRate ? "success" : "danger",
            label: t("executiveMetrics.vsPriorWeek"),
          }}
        />
      </KpiCardGrid>

      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
        <ChartCard
          title={t("executiveMetrics.operationalTrend")}
          description={t("executiveMetrics.operationalTrendDescription")}
          value={`${current.kitchenFulfillment}%`}
          detail={t("executiveMetrics.currentKitchenFulfillment")}
          className="xl:col-span-2"
          action={reportingWindowSelect("operational", t("executiveMetrics.operationalTrend"))}
          footer={t("executiveMetrics.trendGuidance")}
        >
          <ChartContainer
            config={performanceChartConfig}
            className="h-80 w-full aspect-auto"
            aria-label={t("executiveMetrics.operationalTrendAccessible")}
            data-testid="operational-trend-chart"
          >
            <AreaChart data={operationalPeriods} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
              <defs>
                {Object.keys(performanceChartConfig).map((key) => (
                  <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0.02} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
              <XAxis dataKey="period" reversed={reversed} tickFormatter={formatPeriod} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis orientation={yAxisOrientation} domain={[60, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} width={42} />
              <ReferenceLine y={95} stroke={chartColorPreset.surface.axis} strokeDasharray="4 4" />
              <ChartTooltip cursor={{ stroke: chartColorPreset.surface.border }} content={<ChartTooltipContent labelFormatter={(value) => formatPeriod(String(value))} />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Area type="monotone" dataKey="approvalSla" stroke="var(--color-approvalSla)" fill="url(#fill-approvalSla)" strokeWidth={2} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
              <Area type="monotone" dataKey="kitchenFulfillment" stroke="var(--color-kitchenFulfillment)" fill="url(#fill-kitchenFulfillment)" strokeWidth={2} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
              <Area type="monotone" dataKey="deliveryClosure" stroke="var(--color-deliveryClosure)" fill="url(#fill-deliveryClosure)" strokeWidth={2} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
            </AreaChart>
          </ChartContainer>
          <ChartDataTable<GmAnalyticsPoint>
            caption={t("executiveMetrics.operationalTrendTable")}
            rows={operationalPeriods}
            columns={[
              { key: "period", header: t("executiveMetrics.period"), format: (value) => formatPeriod(String(value)) },
              { key: "approvalSla", header: t("executiveMetrics.approvalSla"), format: (value) => `${value}%` },
              { key: "kitchenFulfillment", header: t("executiveMetrics.kitchenFulfillment"), format: (value) => `${value}%` },
              { key: "deliveryClosure", header: t("executiveMetrics.deliveryClosure"), format: (value) => `${value}%` },
            ]}
          />
        </ChartCard>

        <ChartCard
          title={t("executiveMetrics.productionVsPlan")}
          description={t("executiveMetrics.productionVsPlanDescription")}
          action={reportingWindowSelect("production", t("executiveMetrics.productionVsPlan"))}
          footer={t("executiveMetrics.productionGuidance")}
        >
          <ChartContainer config={productionChartConfig} className="h-72 w-full aspect-auto" aria-label={t("executiveMetrics.productionVsPlanAccessible")} data-testid="production-chart">
            <BarChart data={productionPeriods} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
              <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
              <XAxis dataKey="period" reversed={reversed} tickFormatter={formatPeriod} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis orientation={yAxisOrientation} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} width={48} />
              <ChartTooltip cursor={{ fill: chartColorPreset.surface.backgroundMuted }} content={<ChartTooltipContent labelFormatter={(value) => formatPeriod(String(value))} />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="productionActualKg" fill="var(--color-productionActualKg)" activeBar={{ fill: chartColorPreset.interaction.hover[0] }} radius={[4, 4, 0, 0]} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
              <Bar dataKey="productionPlanKg" fill="var(--color-productionPlanKg)" activeBar={{ fill: chartColorPreset.interaction.hover[5] }} radius={[4, 4, 0, 0]} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
            </BarChart>
          </ChartContainer>
          <ChartDataTable<GmAnalyticsPoint>
            caption={t("executiveMetrics.productionVsPlan")}
            rows={productionPeriods}
            columns={[
              { key: "period", header: t("executiveMetrics.period"), format: (value) => formatPeriod(String(value)) },
              { key: "productionActualKg", header: t("executiveMetrics.actualKg") },
              { key: "productionPlanKg", header: t("executiveMetrics.planKg") },
            ]}
          />
        </ChartCard>

        <ChartCard
          title={t("executiveMetrics.inventoryDistribution")}
          description={t("executiveMetrics.inventoryDistributionDescription")}
          action={reportingWindowSelect("inventory", t("executiveMetrics.inventoryDistribution"))}
          footer={t("executiveMetrics.inventoryGuidance")}
        >
          <ChartContainer config={inventoryChartConfig} className="h-72 w-full aspect-auto" aria-label={t("executiveMetrics.inventoryDistributionAccessible")} data-testid="inventory-chart">
            <BarChart data={inventoryRows} layout="vertical" margin={{ top: 8, right: 8, left: 8, bottom: 0 }} accessibilityLayer>
              <CartesianGrid horizontal={false} stroke={chartColorPreset.surface.grid} />
              <XAxis type="number" reversed={reversed} tickFormatter={(value) => formatInventoryValue(Number(value))} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="location" orientation={yAxisOrientation} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} width={96} />
              <ChartTooltip cursor={{ fill: chartColorPreset.surface.backgroundMuted }} content={<ChartTooltipContent formatter={(value, name) => <><span className="text-[var(--chart-axis)]">{inventoryChartConfig[String(name) as keyof typeof inventoryChartConfig]?.label}</span><span className="ms-auto font-mono font-medium text-[var(--chart-tooltip-foreground)]">{formatInventoryValue(Number(value))}</span></>} />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="value" stackId="inventory" fill="var(--color-value)" activeBar={{ fill: chartColorPreset.interaction.hover[1] }} radius={[0, 4, 4, 0]} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
              <Bar dataKey="atRiskValue" stackId="inventory" fill="var(--color-atRiskValue)" activeBar={{ fill: chartColorPreset.interaction.hover[3] }} radius={[0, 4, 4, 0]} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
            </BarChart>
          </ChartContainer>
          <ChartDataTable
            caption={t("executiveMetrics.inventoryDistribution")}
            rows={inventoryRows}
            columns={[
              { key: "location", header: t("executiveMetrics.location") },
              { key: "value", header: t("executiveMetrics.inventoryValue"), format: (value) => formatInventoryValue(Number(value)) },
              { key: "atRiskValue", header: t("executiveMetrics.atRiskValue"), format: (value) => formatInventoryValue(Number(value)) },
            ]}
          />
        </ChartCard>

        <ChartCard
          title={t("executiveMetrics.approvalMix")}
          description={t("executiveMetrics.approvalMixDescription")}
          value={approvalTotal.toLocaleString(locale)}
          detail={t("executiveMetrics.totalDecisions")}
          action={reportingWindowSelect("approvals", t("executiveMetrics.approvalMix"))}
          footer={t("executiveMetrics.approvalGuidance")}
        >
          <ChartContainer config={approvalChartConfig} className="h-72 w-full aspect-auto" aria-label={t("executiveMetrics.approvalMixAccessible")} data-testid="approval-chart">
            <PieChart accessibilityLayer>
              <ChartTooltip content={<ChartTooltipContent nameKey="status" hideLabel />} />
              <Pie data={approvalPie} dataKey="count" nameKey="status" innerRadius={58} outerRadius={92} paddingAngle={2} stroke={chartColorPreset.surface.background} strokeWidth={2} isAnimationActive={false}>
                <Label content={({ viewBox }) => {
                  if (!viewBox || !("cx" in viewBox) || !("cy" in viewBox)) return null;
                  return (
                    <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                      <tspan x={viewBox.cx} y={viewBox.cy} fill={chartColorPreset.surface.label} className="text-2xl font-semibold">{approvalTotal}</tspan>
                      <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} fill={chartColorPreset.surface.axis} className="text-xs">{t("executiveMetrics.decisions")}</tspan>
                    </text>
                  );
                }} />
              </Pie>
              <ChartLegend content={<ChartLegendContent nameKey="status" className="flex-wrap" />} />
            </PieChart>
          </ChartContainer>
          <ChartDataTable
            caption={t("executiveMetrics.approvalMix")}
            rows={analytics.approvalStatus}
            columns={[
              { key: "status", header: t("executiveMetrics.status"), format: (value) => t(`generalManager.approvalStatus.${String(value).toLowerCase()}`) },
              { key: "count", header: t("executiveMetrics.count") },
            ]}
          />
        </ChartCard>

        <ChartCard
          title={t("executiveMetrics.financeExportHealth")}
          description={t("executiveMetrics.financeExportDescription")}
          action={(
            <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center">
              <Badge variant={financeWindowValue >= 99 ? "success" : "warning"}>{financeWindowValue >= 99 ? t("executiveMetrics.onTarget") : t("executiveMetrics.watch")}</Badge>
              {reportingWindowSelect("finance", t("executiveMetrics.financeExportHealth"))}
            </div>
          )}
          footer={t("executiveMetrics.financeGuidance")}
        >
          <ChartContainer config={financeChartConfig} className="h-72 w-full aspect-auto" aria-label={t("executiveMetrics.financeExportAccessible")} data-testid="finance-chart">
            <RadialBarChart data={financeData} startAngle={90} endAngle={-270} innerRadius={78} outerRadius={118} accessibilityLayer>
              <PolarAngleAxis type="number" domain={[0, 100]} dataKey="value" tick={false} />
              <RadialBar dataKey="value" background={{ fill: chartColorPreset.surface.backgroundMuted }} cornerRadius={8} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
              <Label content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox) || !("cy" in viewBox)) return null;
                return (
                  <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={viewBox.cx} y={viewBox.cy} fill={chartColorPreset.surface.label} className="text-3xl font-semibold">{financeWindowValue}%</tspan>
                    <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 24} fill={chartColorPreset.surface.axis} className="text-xs">{t("executiveMetrics.health")}</tspan>
                  </text>
                );
              }} />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            </RadialBarChart>
          </ChartContainer>
          <ChartDataTable caption={t("executiveMetrics.financeExportHealth")} rows={financeData} columns={[{ key: "name", header: t("executiveMetrics.metric"), format: () => t("executiveMetrics.health") }, { key: "value", header: t("executiveMetrics.value"), format: (value) => `${value}%` }]} />
        </ChartCard>

        <ChartCard
          title={t("executiveMetrics.crossFunctionalPerformance")}
          description={t("executiveMetrics.crossFunctionalDescription")}
          action={reportingWindowSelect("performance", t("executiveMetrics.crossFunctionalPerformance"))}
          footer={t("executiveMetrics.crossFunctionalGuidance")}
          className="xl:col-span-2"
          contentClassName="gap-4"
        >
          <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(17rem,0.8fr)] xl:items-center">
            <ChartContainer config={areaChartConfig} className="h-80 w-full aspect-auto sm:h-96" aria-label={t("executiveMetrics.crossFunctionalAccessible")} data-testid="performance-radar-chart">
              <RadarChart data={performanceRows} outerRadius="72%" accessibilityLayer>
                <PolarGrid stroke={chartColorPreset.surface.grid} />
                <PolarAngleAxis dataKey="area" tick={{ fill: chartColorPreset.surface.axis, fontSize: 11 }} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Radar dataKey="target" stroke="var(--color-target)" fill="var(--color-target)" fillOpacity={0.08} strokeDasharray="4 4" isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
                <Radar dataKey="actual" stroke="var(--color-actual)" fill="var(--color-actual)" fillOpacity={0.24} strokeWidth={2} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
              </RadarChart>
            </ChartContainer>
            <section
              aria-label={t("executiveMetrics.performanceBreakdown")}
              className="rounded-lg border border-[var(--chart-border)] bg-[var(--chart-background-muted)] p-3 sm:p-4"
            >
              <p className="mb-3 text-sm font-medium text-[var(--chart-label)]">{t("executiveMetrics.performanceBreakdown")}</p>
              <div className="space-y-3">
                {performanceRows.map((item) => {
                  const gap = Math.max(0, item.target - item.actual);
                  const progressColor = gap <= 2
                    ? chartColorPreset.semantic.success
                    : gap <= 5
                      ? chartColorPreset.semantic.warning
                      : chartColorPreset.semantic.destructive;
                  return (
                    <div key={item.area} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="min-w-0 truncate font-medium text-[var(--chart-label)]">{item.area}</span>
                        <span className="shrink-0 font-mono text-[var(--chart-axis)] tabular-nums">
                          {item.actual}% / {item.target}%
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={t("executiveMetrics.areaPerformanceAccessible", { area: item.area, actual: item.actual, target: item.target })}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={item.actual}
                        className="h-1.5 overflow-hidden rounded-full bg-[var(--chart-background)] ring-1 ring-[var(--chart-border)]"
                      >
                        <div className="h-full rounded-full transition-[width] motion-progress" style={{ width: `${item.actual}%`, backgroundColor: progressColor }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
          <ChartDataTable caption={t("executiveMetrics.crossFunctionalPerformance")} rows={performanceRows} columns={[{ key: "area", header: t("executiveMetrics.area") }, { key: "actual", header: t("executiveMetrics.actual") }, { key: "target", header: t("executiveMetrics.target") }]} />
        </ChartCard>

        <ChartCard
          title={t("executiveMetrics.orderThroughput")}
          description={t("executiveMetrics.orderThroughputDescription")}
          action={reportingWindowSelect("orders", t("executiveMetrics.orderThroughput"))}
          footer={t("executiveMetrics.orderGuidance")}
          className="xl:col-span-2"
        >
          <ChartContainer config={orderChartConfig} className="h-72 w-full aspect-auto" aria-label={t("executiveMetrics.orderThroughputAccessible")} data-testid="orders-chart">
            <LineChart data={orderPeriods} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
              <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
              <XAxis dataKey="period" reversed={reversed} tickFormatter={formatPeriod} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis orientation={yAxisOrientation} tick={{ fill: chartColorPreset.surface.axis }} tickLine={false} axisLine={false} width={40} />
              <ChartTooltip cursor={{ stroke: chartColorPreset.surface.border }} content={<ChartTooltipContent labelFormatter={(value) => formatPeriod(String(value))} />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Line type="monotone" dataKey="ordersCompleted" stroke="var(--color-ordersCompleted)" strokeWidth={2} dot={{ r: 3, fill: chartColorPreset.semantic.success, stroke: chartColorPreset.surface.background }} activeDot={{ r: 5, fill: chartColorPreset.interaction.active[2], stroke: chartColorPreset.surface.background }} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
              <Line type="monotone" dataKey="ordersDelayed" stroke="var(--color-ordersDelayed)" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3, fill: chartColorPreset.semantic.destructive, stroke: chartColorPreset.surface.background }} activeDot={{ r: 5, fill: chartColorPreset.interaction.active[4], stroke: chartColorPreset.surface.background }} isAnimationActive={motion.isAnimationActive} animationDuration={motion.animationDuration} />
            </LineChart>
          </ChartContainer>
          <ChartDataTable<GmAnalyticsPoint>
            caption={t("executiveMetrics.orderThroughput")}
            rows={orderPeriods}
            columns={[
              { key: "period", header: t("executiveMetrics.period"), format: (value) => formatPeriod(String(value)) },
              { key: "ordersCompleted", header: t("executiveMetrics.completed") },
              { key: "ordersDelayed", header: t("executiveMetrics.delayed") },
            ]}
          />
        </ChartCard>
      </div>

    </div>
  );
}
