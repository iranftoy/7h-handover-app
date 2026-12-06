import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <div className="space-y-2">
      {ok ? (
        <div className={cn("flex items-start gap-2 rounded-xl bg-success-container px-3.5 py-2.5 text-xs text-on-success-container")}>
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{ok}</span>
        </div>
      ) : null}
      {error ? (
        <div className={cn("flex items-start gap-2 rounded-xl bg-error-container px-3.5 py-2.5 text-xs text-on-error-container")}>
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
