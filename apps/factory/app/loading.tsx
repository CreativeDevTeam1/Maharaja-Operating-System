"use client";

import { PageLoading } from "@maharaja/ui";
import { useFactoryTranslation } from "@/lib";

export default function Loading() {
  const { t } = useFactoryTranslation();
  return <PageLoading label={t("Loading Factory OS", "جارٍ تحميل نظام المصنع")} />;
}
