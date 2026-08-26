"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartCard,
  ChartContainer,
  ChartDataTable,
  ChartLegend,
  ChartLegendContent,
  ChartReportingWindowSelect,
  ChartTooltip,
  ChartTooltipContent,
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

type ReportingWindow = "4" | "8" | "12" | "custom";

type OperationalPerformanceTrendCardProps = {
  analytics: GmAnalytics;
  className?: string;
};

export function OperationalPerformanceTrendCard({
  analytics,
  className,
}: OperationalPerformanceTrendCardProps) {
  const { language, t } = useFactoryTranslation();
  const { reversed, yAxisOrientation } = useChartDirection();
  const motion = useChartMotion();
  const gradientPrefix = React.useId().replaceAll(":", "");
  const [reportingWindow, setReportingWindow] = React.useState<ReportingWindow>("8");
  const [customRange, setCustomRange] = React.useState({ from: analytics.periods[0]?.period ?? "", to: analytics.periods.at(-1)?.period ?? "" });
  const locale = language === "ar" ? "ar-EG" : "en-EG";
  const operationalPeriods = reportingWindow === "custom"
    ? analytics.periods.filter((period) => (!customRange.from || period.period >= customRange.from) && (!customRange.to || period.period <= customRange.to))
    : analytics.periods.slice(-Number(reportingWindow));
  const measuredPeriods = operationalPeriods.filter((period) =>
    period.approvalSla > 0 || period.kitchenFulfillment > 0 || period.deliveryClosure > 0,
  );
  // ponytail: the API has no denominator/activity flags yet; treat zero as no data until it does.
  const chartPeriods = measuredPeriods.map((period) => ({
    ...period,
    approvalSla: period.approvalSla || undefined,
    kitchenFulfillment: period.kitchenFulfillment || undefined,
    deliveryClosure: period.deliveryClosure || undefined,
  }));
  const current = measuredPeriods.at(-1);

  const formatPeriod = React.useCallback(
    (value: string) => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" })
      .format(new Date(`${value}T00:00:00`)),
    [locale],
  );
  const reportingWindowOptions = React.useMemo(() => ([
    { value: "4", label: t("executiveMetrics.lastWeeks", { count: 4 }) },
    { value: "8", label: t("executiveMetrics.lastWeeks", { count: 8 }) },
    { value: "12", label: t("executiveMetrics.lastWeeks", { count: 12 }) },
    { value: "custom", label: t("Custom", "مخصص") },
  ]), [t]);
  const performanceChartConfig = React.useMemo(() => ({
    approvalSla: { ...performanceConfig.approvalSla, label: t("executiveMetrics.approvalSla") },
    kitchenFulfillment: { ...performanceConfig.kitchenFulfillment, label: t("executiveMetrics.kitchenFulfillment") },
    deliveryClosure: { ...performanceConfig.deliveryClosure, label: t("executiveMetrics.deliveryClosure") },
  } satisfies ChartConfig), [t]);

  function updateReportingWindow(value: string) {
    if (value === "4" || value === "8" || value === "12" || value === "custom") {
      setReportingWindow(value);
    }
  }

  if (!current || measuredPeriods.length < 2) {
    return (
      <ChartCard
        title={t("executiveMetrics.operationalTrend")}
        description={t("executiveMetrics.operationalTrendDescription")}
        state="empty"
        stateTitle={t("executiveMetrics.noDataTitle")}
        stateDescription={t("executiveMetrics.noDataDescription")}
        className={className}
        data-testid="operational-performance-trend-card"
      />
    );
  }

  return (
    <ChartCard
      title={t("executiveMetrics.operationalTrend")}
      description={t("executiveMetrics.operationalTrendDescription")}
      value={current.kitchenFulfillment > 0 ? `${current.kitchenFulfillment}%` : "—"}
      detail={t("executiveMetrics.currentKitchenFulfillment")}
      className={className}
      action={(
        <ChartReportingWindowSelect
          value={reportingWindow}
          onValueChange={updateReportingWindow}
          options={reportingWindowOptions}
          ariaLabel={t("executiveMetrics.reportingWindowFor", {
            chart: t("executiveMetrics.operationalTrend"),
          })}
          testId="operational-reporting-window"
          customRange={{
            value: "custom",
            ...customRange,
            fromLabel: t("From date", "من تاريخ"),
            toLabel: t("To date", "إلى تاريخ"),
            onFromChange: (from) => setCustomRange((current) => ({ ...current, from })),
            onToChange: (to) => setCustomRange((current) => ({ ...current, to })),
          }}
        />
      )}
      footer={t("executiveMetrics.trendGuidance")}
      data-testid="operational-performance-trend-card"
    >
      <ChartContainer
        config={performanceChartConfig}
        className="h-80 w-full aspect-auto"
        aria-label={t("executiveMetrics.operationalTrendAccessible")}
        data-testid="operational-trend-chart"
      >
        <AreaChart
          data={chartPeriods}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          accessibilityLayer
        >
          <defs>
            {Object.keys(performanceChartConfig).map((key) => (
              <linearGradient key={key} id={`${gradientPrefix}-fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.28} />
                <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke={chartColorPreset.surface.grid} />
          <XAxis
            dataKey="period"
            reversed={reversed}
            tickFormatter={formatPeriod}
            tick={{ fill: chartColorPreset.surface.axis }}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
          />
          <YAxis
            orientation={yAxisOrientation}
            domain={[0, 100]}
            tickFormatter={(value) => `${value}%`}
            tick={{ fill: chartColorPreset.surface.axis }}
            tickLine={false}
            axisLine={false}
            width={42}
          />
          <ReferenceLine y={95} stroke={chartColorPreset.surface.axis} strokeDasharray="4 4" />
          <ChartTooltip
            cursor={{ stroke: chartColorPreset.surface.border }}
            content={<ChartTooltipContent labelFormatter={(value) => formatPeriod(String(value))} />}
          />
          <ChartLegend content={<ChartLegendContent />} />
          <Area
            type="monotone"
            dataKey="approvalSla"
            stroke="var(--color-approvalSla)"
            fill={`url(#${gradientPrefix}-fill-approvalSla)`}
            strokeWidth={2}
            isAnimationActive={motion.isAnimationActive}
            animationDuration={motion.animationDuration}
          />
          <Area
            type="monotone"
            dataKey="kitchenFulfillment"
            stroke="var(--color-kitchenFulfillment)"
            fill={`url(#${gradientPrefix}-fill-kitchenFulfillment)`}
            strokeWidth={2}
            isAnimationActive={motion.isAnimationActive}
            animationDuration={motion.animationDuration}
          />
          <Area
            type="monotone"
            dataKey="deliveryClosure"
            stroke="var(--color-deliveryClosure)"
            fill={`url(#${gradientPrefix}-fill-deliveryClosure)`}
            strokeWidth={2}
            isAnimationActive={motion.isAnimationActive}
            animationDuration={motion.animationDuration}
          />
        </AreaChart>
      </ChartContainer>
      <ChartDataTable<GmAnalyticsPoint>
        caption={t("executiveMetrics.operationalTrendTable")}
        rows={measuredPeriods}
        columns={[
          { key: "period", header: t("executiveMetrics.period"), format: (value) => formatPeriod(String(value)) },
          { key: "approvalSla", header: t("executiveMetrics.approvalSla"), format: (value) => Number(value) > 0 ? `${value}%` : t("executiveMetrics.noDataTitle") },
          { key: "kitchenFulfillment", header: t("executiveMetrics.kitchenFulfillment"), format: (value) => Number(value) > 0 ? `${value}%` : t("executiveMetrics.noDataTitle") },
          { key: "deliveryClosure", header: t("executiveMetrics.deliveryClosure"), format: (value) => Number(value) > 0 ? `${value}%` : t("executiveMetrics.noDataTitle") },
        ]}
      />
    </ChartCard>
  );
}
