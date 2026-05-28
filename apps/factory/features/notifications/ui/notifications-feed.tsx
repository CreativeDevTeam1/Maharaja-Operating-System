"use client";

import { Bell, ChevronRight, Clock, Flag, Inbox } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import { kindIconMap, kindRingClass, priorityBadgeClass, sourceIconMap } from "./styles";

type LanguageCode = "en" | "ar";

export function NotificationsFeed({
  rows,
  total,
  selectedId,
  language,
  onSelect,
  t,
  priorityLabel,
  sourceLabel,
}: {
  rows: Notification[];
  total: number;
  selectedId: string;
  language: LanguageCode;
  onSelect(notification: Notification): void;
  t: (en: string, ar: string) => string;
  priorityLabel(value: NotificationPriority): string;
  sourceLabel(value: NotificationSource): string;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
          <Inbox className="size-4 text-muted-foreground" />
          {t("Notification feed", "قائمة الإشعارات")}
        </CardTitle>
        <CardDescription className="text-xs">
          {t(`Showing ${rows.length} of ${total} notifications.`, `عرض ${rows.length} من ${total} إشعارًا.`)}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Bell}
              title={t("You're all caught up", "لقد لحقت بكل شيء")}
              description={t("No notifications match the current filters.", "لا توجد إشعارات مطابقة للفلاتر.")}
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
