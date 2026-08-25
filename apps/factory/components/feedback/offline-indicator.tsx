"use client";

import { WifiOff } from "lucide-react";
import { Badge, Tooltip, TooltipContent, TooltipTrigger } from "@maharaja/ui";
import { useOnline } from "@/lib";
import { useFactoryTranslation } from "@/lib";

/**
 * Persists in the header (not a toast) for as long as the connection is down —
 * an ongoing state belongs on screen the whole time, not flashed once and
 * forgotten. Pages keep showing their last cached data underneath; this is
 * just the "why are the numbers not moving" explanation for it.
 */
export function OfflineIndicator() {
  const online = useOnline();
  const { t } = useFactoryTranslation();

  if (online) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant="outline"
          className="gap-1.5 border-warning/40 bg-warning/10 text-warning-foreground"
        >
          <WifiOff className="size-3.5" aria-hidden="true" />
          <span className="hidden text-xs font-medium sm:inline">{t("Offline", "غير متصل")}</span>
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        {t(
          "No connection — showing the last data loaded. Nothing can be saved until you're back online.",
          "لا يوجد اتصال — يتم عرض آخر بيانات تم تحميلها. لا يمكن حفظ أي شيء حتى تعود إلى الاتصال.",
        )}
      </TooltipContent>
    </Tooltip>
  );
}
