import { AlertCircle, CheckCircle2 } from "lucide-react";

export function ValidationItem({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-border/60 px-2.5 py-2 sm:px-3 sm:py-2.5">
      {ok ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-foreground dark:text-success-foreground" />
      ) : (
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger-foreground dark:text-danger-foreground" />
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">{detail}</p>
      </div>
    </div>
  );
}
