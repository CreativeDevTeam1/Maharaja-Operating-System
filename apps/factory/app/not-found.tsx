"use client";

import Link from "next/link";
import { Button, EmptyState } from "@maharaja/ui";
import { useFactoryTranslation } from "@/lib";

export default function NotFound() {
  const { t } = useFactoryTranslation();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <EmptyState
        title={t("Page not found", "الصفحة غير موجودة")}
        description={t("The Factory route you requested does not exist.", "صفحة نظام المصنع التي طلبتها غير موجودة.")}
        action={
          <Button asChild>
            <Link href="/dashboard">{t("Back to dashboard", "العودة إلى لوحة التحكم")}</Link>
          </Button>
        }
      />
    </main>
  );
}
