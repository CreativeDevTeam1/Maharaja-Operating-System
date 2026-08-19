"use client";

import { AlertTriangle } from "lucide-react";
import { Button, ErrorState } from "@maharaja/ui";
import { useFactoryTranslation } from "@/lib";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useFactoryTranslation();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <ErrorState
        icon={AlertTriangle}
        title={t("Factory workspace failed to load", "تعذر تحميل نظام المصنع")}
        description={t(error.message, "حدث خطأ غير متوقع. حاول مرة أخرى.")}
        action={<Button onClick={reset}>{t("Try again", "حاول مرة أخرى")}</Button>}
      />
    </main>
  );
}
