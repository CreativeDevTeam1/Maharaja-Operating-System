"use client";

import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import {
  Badge,
  Button,
  KpiCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  DataTableScroll,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
} from "@/components";
import { useDashboardOverview } from "../application/use-dashboard-overview";

const priorityClass = {
  high: "text-red-700 dark:text-red-400",
  medium: "text-yellow-700 dark:text-yellow-400",
  low: "text-muted-foreground",
};

const statusClass = {
  approved: "border-green-500/20 bg-green-500/10 text-green-700 dark:text-green-400",
  pending: "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  exception: "border-red-500/20 bg-red-500/10 text-red-700 dark:text-red-400",
};

const healthClass = {
  healthy: "bg-green-500",
  warning: "bg-yellow-500",
  critical: "bg-red-500",
};

export function FactoryDashboard() {
  const state = useDashboardOverview();

  if (state.status === "loading") {
    return <PageLoading variant="table" />;
  }

  if (state.status === "error") {
    return <PageError message={state.error} />;
  }

  return (
    <PageContainer>
      <PageHeader
        title="Operations Dashboard"
        description="Backend-ready dashboard data is loaded through a repository contract and currently served by a mock adapter."
        actions={
          <Button asChild>
            <Link href="/dashboard/inventory/new-goods-receipt">New goods receipt</Link>
          </Button>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {state.data.metrics.map((metric) => (
          <KpiCard
            key={metric.id}
            icon={metric.icon}
            label={metric.label}
            value={metric.value}
            sub={metric.description}
            tone={metric.tone}
            delta={metric.delta}
          />
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <SectionCard
          title="Priority Work Queue"
          description="Permission-aware links into inventory execution workflows."
          contentPadding="bare"
        >
          <DataTableScroll>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-6">Reference</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pe-6" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.data.queue.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="ps-6 font-mono text-xs font-medium">{item.reference}</TableCell>
                    <TableCell>
                      <div className="font-medium">{item.title}</div>
                      <div className="text-xs text-muted-foreground">{item.source}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{item.age}</TableCell>
                    <TableCell className={cn("text-xs font-medium", priorityClass[item.priority])}>
                      {item.priority}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("capitalize", statusClass[item.status])}>
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="pe-6 text-end">
                      <Button variant="ghost" size="icon-sm" asChild aria-label={`Open ${item.reference}`}>
                        <Link href={item.href}>
                          <ChevronRight className="size-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataTableScroll>
        </SectionCard>

        <SectionCard
          icon={ShieldCheck}
          title="System Readiness"
          description="Integration checkpoints for the next backend phase."
          contentClassName="space-y-4"
        >
          {state.data.health.map((signal) => (
            <div key={signal.id} className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{signal.label}</p>
                <p className="truncate text-xs text-muted-foreground">{signal.value}</p>
              </div>
              <span className={cn("size-2.5 shrink-0 rounded-full", healthClass[signal.state])} />
            </div>
          ))}
        </SectionCard>
      </section>
    </PageContainer>
  );
}
