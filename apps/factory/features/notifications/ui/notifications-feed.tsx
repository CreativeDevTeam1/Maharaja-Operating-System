"use client";

import { Bell, ChevronRight, Clock, Flag, Inbox } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeaderFilters,
  CardHeaderLayout,
  EmptyState,
  ErrorState,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import type { NotificationTab } from "../domain/filters";
import { kindIconMap, kindRingClass, priorityBadgeClass, sourceIconMap } from "./styles";
import { shortId, type FactoryTranslator } from "@/lib";

type LanguageCode = "en" | "ar";
type TabCounts = Record<NotificationTab, number>;
type FeedStatus = "loading" | "ready" | "error";
type LocalizedText = string | { en: string; ar: string };

function localized(value: LocalizedText | undefined, language: LanguageCode): string {
  if (!value) return "";
  return typeof value === "string" ? value : value[language] || value.en;
}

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
  status,
  error,
  onRetry,
}: {
  rows: Notification[];
  total: number;
  selectedId: string;
  language: LanguageCode;
  onSelect(notification: Notification, trigger: HTMLButtonElement): void;
  t: FactoryTranslator;
  priorityLabel(value: NotificationPriority): string;
  sourceLabel(value: NotificationSource): string;
  tab: NotificationTab;
  onTabChange(value: NotificationTab): void;
  tabCounts: TabCounts;
  priority: NotificationPriority | "all";
  onPriorityChange(value: NotificationPriority | "all"): void;
  status: FeedStatus;
  error: string | null;
  onRetry(): void;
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

  const description = status === "loading"
    ? t("Loading notifications…", "جارٍ تحميل الإشعارات…")
    : t(`Showing ${rows.length} of ${total} notifications.`, `عرض ${rows.length} من ${total} إشعارًا.`);

  return (
    <Card data-slot="notification-center-card">
      <CardHeaderLayout
        className="pb-3"
        title={t("notifications.notificationFeed")}
        description={<span aria-live="polite">{description}</span>}
        leading={<Inbox aria-hidden="true" className="size-4 text-muted-foreground" />}
        controlsLabel={t("Notification filters", "\u0641\u0644\u0627\u062a\u0631 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062a")}
        controls={
        <CardHeaderFilters
          aria-label={t("Notification filters", "فلاتر الإشعارات")}
          data-slot="notification-feed-filters"
        >
          <div className="space-y-1.5 sm:w-48">
            <Label className="text-xs">{t("notifications.view")}</Label>
            <Select value={tab} onValueChange={(value) => onTabChange(value as NotificationTab)}>
              <SelectTrigger aria-label={t("notifications.notificationView")}>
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

          <div className="space-y-1.5 sm:w-44">
            <Label className="text-xs">{t("notifications.priority")}</Label>
            <Select value={priority} onValueChange={(value) => onPriorityChange(value as NotificationPriority | "all")}>
              <SelectTrigger aria-label={t("notifications.priorityFilter")}>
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
        </CardHeaderFilters>
        }
      />

      <CardContent className="min-h-80 p-0" data-slot="notification-feed-content">
        {status === "loading" ? (
          <div role="status" aria-label={t("Loading notifications", "جارٍ تحميل الإشعارات")} className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-start gap-3 px-3 py-3 sm:px-4">
                <Skeleton className="size-9 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3 w-4/5" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
            <span className="sr-only">{t("Loading notifications", "جارٍ تحميل الإشعارات")}</span>
          </div>
        ) : status === "error" ? (
          <div className="p-6">
            <ErrorState
              className="min-h-64"
              title={t("Unable to load notifications", "تعذر تحميل الإشعارات")}
              description={t("Check your connection and try again.", "تحقق من اتصالك ثم أعد المحاولة.")}
              error={error}
              onRetry={onRetry}
              retryLabel={t("Try again", "إعادة المحاولة")}
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="flex min-h-80 items-center justify-center p-6">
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
              const time = localized(row.time, language);
              const timestamp = localized(row.timestamp, language);
              const category = localized(row.category, language);

              return (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={(event) => onSelect(row, event.currentTarget)}
                    className={cn(
                      "group flex min-h-11 w-full items-start gap-3 px-3 py-3 text-start transition-colors hover:bg-muted/40 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-4",
                      row.unread && "bg-info/[0.04]",
                      isSelected && "ring-1 ring-inset ring-info/40",
                    )}
                    aria-haspopup="dialog"
                    aria-expanded={isSelected}
                    data-notification-id={row.id}
                  >
                    <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", kindRingClass(row.kind))}>
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className={cn("text-sm", row.unread ? "font-semibold text-foreground" : "text-foreground/90")}>{title}</p>
                        {row.unread ? <span className="size-1.5 shrink-0 rounded-full bg-info" aria-hidden /> : null}
                        <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(row.priority))}>
                          <Flag className="me-1 size-3" />
                          {priorityLabel(row.priority)}
                        </Badge>
                        <Badge variant="outline" className="h-5 text-[10px]">
                          <SourceIcon className="me-1 size-3" />
                          {sourceLabel(row.source)}
                        </Badge>
                        {category ? <span className="text-[11px] text-muted-foreground">· {category}</span> : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{message}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                        <Clock className="size-3" />
                        <span>{time}</span>
                        <span className="text-border">·</span>
                        <span>{timestamp}</span>
                        <span className="text-border">·</span>
                        <span>{shortId(row.id)}</span>
                      </div>
                    </div>
                    <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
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
