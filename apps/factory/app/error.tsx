"use client";

import { AlertTriangle } from "lucide-react";
import { Button, ErrorState } from "@maharaja/ui";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <ErrorState
        icon={AlertTriangle}
        title="Factory workspace failed to load"
        description={error.message}
        action={<Button onClick={reset}>Try again</Button>}
      />
    </main>
  );
}
