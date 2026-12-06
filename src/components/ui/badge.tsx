import { cn } from "@/lib/cn";
import { DOC_STATUS_LABELS, DOC_STATUS_STYLES } from "@/lib/constants";

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-md px-2 text-[11px] font-medium tracking-wide",
        DOC_STATUS_STYLES[status] ?? DOC_STATUS_STYLES.DRAFT,
        className
      )}
    >
      {DOC_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function PinnedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-md bg-primary/10 px-2 text-[11px] font-medium text-primary",
        className
      )}
    >
      置顶
    </span>
  );
}

export function MetaDot() {
  return <span className="text-outline-variant">·</span>;
}
