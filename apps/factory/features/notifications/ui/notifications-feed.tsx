"use client";

import { Bell, ChevronRight, Clock, Flag, Inbox } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import type { NotificationTab } from "../domain/filters";
import { kindIconMap, kindRingClass, priorityBadgeClass, sourceIconMap } from "./styles";
import type { FactoryTranslator } from "@/lib";

type LanguageCode = "en" | "ar";
type TabCounts = Record<NotificationTab, number>;

export function NotificationsFeed({
  rows,
  total,
  selectedId,
  language,
  onSelect,
  t,
  priorityLabel,
  sourceLabel,
  tab,
  onTabChange,
  tabCounts,
  priority,
  onPriorityChange,
  source,
  onSourceChange,
  unreadOnly,
  onUnreadOnlyChange,
}: {
  rows: Notification[];
  total: number;
  selectedId: string;
  language: LanguageCode;
  onSelect(notification: Notification): void;
  t: FactoryTranslator;
  priorityLabel(value: NotificationPriority): string;
  sourceLabel(value: NotificationSource): string;
  tab: NotificationTab;
  onTabChange(value: NotificationTab): void;
  tabCounts: TabCounts;
  priority: NotificationPriority | "all";
  onPriorityChange(value: NotificationPriority | "all"): void;
  source: NotificationSource | "all";
  onSourceChange(value: NotificationSource | "all"): void;
  unreadOnly: boolean;
  onUnreadOnlyChange(value: boolean): void;
}) {
  const tabOptions: Array<{ value: NotificationTab; label: string }> = [
    { value: "all", label: t("notifications.all") },
    { value: "unread", label: t("notifications.unread") },
    { value: "alerts", label: t("notifications.alerts") },
    { value: "operations", label: t("notifications.operations") },
    { value: "approvals", label: t("notifications.approvals") },
    { value: "documents", label: t("notifications.documents") },
    { value: "system", label: t("notifications.system") },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              <Inbox className="size-4 text-muted-foreground" />
              {t("notifications.notificationFeed")}
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              {t(`Showing ${rows.length} of ${total} notifications.`, `عرض ${rows.length} من ${total} إشعارًا.`)}
            </CardDescription>
          </div>
          <label className="flex h-8 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <Switch checked={unreadOnly} onCheckedChange={onUnreadOnlyChange} />
            {t("notifications.unreadOnly")}
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
          <div className="w-full space-y-1.5 sm:w-56">
            <Label className="text-xs">{t("notifications.view")}</Label>
            <Select value={tab} onValueChange={(value) => onTabChange(value as NotificationTab)}>
              <SelectTrigger className="w-full" aria-label={t("notifications.notificationView")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {tabOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label} ({tabCounts[option.value]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex w-full flex-wrap items-end justify-start gap-3 sm:w-auto sm:justify-end">
            <div className="w-full space-y-1.5 sm:w-52">
              <Label className="text-xs">{t("notifications.source")}</Label>
              <Select value={source} onValueChange={(value) => onSourceChange(value as NotificationSource | "all")}>
                <SelectTrigger className="w-full" aria-label={t("notifications.sourceFilter")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("notifications.allSources")}</SelectItem>
                  <SelectItem value="Inventory">{t("notifications.inventory")}</SelectItem>
                  <SelectItem value="Alerts">{t("notifications.alerts")}</SelectItem>
                  <SelectItem value="Documents">{t("notifications.documents")}</SelectItem>
                  <SelectItem value="Approvals">{t("notifications.approvals")}</SelectItem>
                  <SelectItem value="System">{t("notifications.system")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-full space-y-1.5 sm:w-44">
              <Label className="text-xs">{t("notifications.priority")}</Label>
              <Select value={priority} onValueChange={(value) => onPriorityChange(value as NotificationPriority | "all")}>
                <SelectTrigger className="w-full" aria-label={t("notifications.priorityFilter")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("notifications.allPriorities")}</SelectItem>
                  <SelectItem value="Critical">{t("notifications.critical")}</SelectItem>
                  <SelectItem value="High">{t("notifications.high")}</SelectItem>
                  <SelectItem value="Normal">{t("notifications.normal")}</SelectItem>
                  <SelectItem value="Low">{t("notifications.low")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Bell}
              title={t("notifications.youReAllCaughtUp")}
              description={t("notifications.noNotificationsMatchTheCurrentFilters")}
            />
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const Icon = kindIconMap[row.kind];
              const SourceIcon = sourceIconMap[row.source];
              const isSelected = row.id === selectedId;
              const title = language === "ar" ? row.title.ar : row.title.en;
              const message = language === "ar" ? row.message.ar : row.message.en;

              return (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(row)}
                    className={cn(
                      "group flex w-full items-start gap-3 px-3 py-3 text-start transition-colors hover:bg-muted/40 sm:px-4",
                      row.unread && "bg-blue-500/[0.04]",
                      isSelected && "ring-1 ring-inset ring-blue-500/40",
                    )}
                  >
                    <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", kindRingClass(row.kind))}>
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className={cn("text-sm", row.unread ? "font-semibold text-foreground" : "text-foreground/90")}>{title}</p>
                        {row.unread ? <span className="size-1.5 shrink-0 rounded-full bg-blue-500" aria-hidden /> : null}
                        <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(row.priority))}>
                          <Flag className="me-1 size-3" />
                          {priorityLabel(row.priority)}
                        </Badge>
                        <Badge variant="outline" className="h-5 text-[10px]">
                          <SourceIcon className="me-1 size-3" />
                          {sourceLabel(row.source)}
                        </Badge>
                        {row.category ? <span className="text-[11px] text-muted-foreground">· {row.category}</span> : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{message}</p>
                      <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                        <Clock className="size-3" />
                        <span>{row.time}</span>
                        <span className="text-border">·</span>
                        <span>{row.timestamp}</span>
                        <span className="text-border">·</span>
                        <span>{row.id}</span>
                      </div>
                    </div>
                    <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
