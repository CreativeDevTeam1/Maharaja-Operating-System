"use client";

import Link from "next/link";
import { AlertCircle, ChevronRight, ShieldCheck } from "lucide-react";
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  KpiCard,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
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
    return (
      <div className="space-y-5 p-4 sm:p-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-lg" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="p-4 sm:p-6">
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase text-muted-foreground sm:text-xs">Factory foundation</p>
          <h1 className="mt-1.5 text-lg font-semibold tracking-tight sm:mt-2 sm:text-xl lg:text-2xl">Operations Dashboard</h1>
          <p className="mt-1.5 max-w-2xl text-xs leading-6 text-muted-foreground sm:mt-2 sm:text-sm">
            Backend-ready dashboard data is loaded through a repository contract and currently served by a mock adapter.
          </p>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
          <Button asChild>
            <Link href="/dashboard/inventory/new-goods-receipt">New goods receipt</Link>
          </Button>
        </div>
      </section>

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
        <Card>
          <CardHeader>
            <CardTitle>Priority Work Queue</CardTitle>
            <CardDescription>Permission-aware links into inventory execution workflows.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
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
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-muted-foreground" />
              System Readiness
            </CardTitle>
            <CardDescription>Integration checkpoints for the next backend phase.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {state.data.health.map((signal) => (
              <div key={signal.id} className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{signal.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{signal.value}</p>
                </div>
                <span className={cn("size-2.5 shrink-0 rounded-full", healthClass[signal.state])} />
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
