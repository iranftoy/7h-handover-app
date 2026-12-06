import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export function Pagination({
  page,
  totalPages,
  basePath,
  query = {},
}: {
  page: number;
  totalPages: number;
  basePath: string;
  query?: Record<string, string | number | undefined | null>;
}) {
  if (totalPages <= 1) return null;

  const href = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    }
    if (target > 1) params.set("page", String(target));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5 pt-2" aria-label="分页">
      <PageLink href={href(page - 1)} disabled={page <= 1} label="上一页">
        <ChevronLeft className="h-4 w-4" />
      </PageLink>
      {start > 1 ? (
        <>
          <PageLink href={href(1)} label="第 1 页">1</PageLink>
          {start > 2 ? <span className="px-1 text-xs text-on-surface-variant">…</span> : null}
        </>
      ) : null}
      {pages.map((p) => (
        <PageLink key={p} href={href(p)} active={p === page} label={`第 ${p} 页`}>
          {p}
        </PageLink>
      ))}
      {end < totalPages ? (
        <>
          {end < totalPages - 1 ? <span className="px-1 text-xs text-on-surface-variant">…</span> : null}
          <PageLink href={href(totalPages)} label={`第 ${totalPages} 页`}>{totalPages}</PageLink>
        </>
      ) : null}
      <PageLink href={href(page + 1)} disabled={page >= totalPages} label="下一页">
        <ChevronRight className="h-4 w-4" />
      </PageLink>
    </nav>
  );
}

function PageLink({
  href,
  children,
  label,
  active,
  disabled,
}: {
  href: string;
  children: React.ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
}) {
  const className = cn(
    "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm transition-colors",
    active
      ? "bg-primary font-medium text-on-primary"
      : "text-on-surface-variant hover:bg-on-surface/5 hover:text-on-surface",
    disabled && "pointer-events-none opacity-35"
  );

  if (disabled) {
    return (
      <span className={className} aria-disabled="true">
        {children}
      </span>
    );
  }

  return (
    <Link href={href} className={className} aria-label={label} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
}
