import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { ArrowUpRight, Clock, Pin } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import { categoryIcon } from "@/lib/icons";
import { StatusBadge } from "@/components/ui/badge";

export type DocCardData = Prisma.DocumentGetPayload<{
  include: {
    category: true;
    cohort: true;
    author: { select: { name: true } };
    tags: { include: { tag: true } };
  };
}>;

export function DocCard({
  doc,
  showStatus = false,
  className,
}: {
  doc: DocCardData;
  showStatus?: boolean;
  className?: string;
}) {
  const Icon = categoryIcon(doc.category?.icon ?? "folder");
  const tags = doc.tags.slice(0, 3);

  return (
    <Link
      href={`/docs/${doc.slug}`}
      className={cn(
        "md-card-hover group flex h-full flex-col rounded-2xl border border-outline-variant/70 bg-surface-container-low p-5 hover:border-primary/40",
        className
      )}
    >
      <div className="flex items-center gap-2">
        {doc.category ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-2.5 py-1 text-[11px] font-medium text-primary">
            <Icon className="h-3.5 w-3.5" />
            {doc.category.name}
          </span>
        ) : (
          <span className="rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] text-on-surface-variant">
            未分类
          </span>
        )}
        {doc.cohort ? (
          <span className="text-[11px] text-on-surface-variant">{doc.cohort.label}</span>
        ) : null}
        <span className="ml-auto flex items-center gap-1">
          {doc.pinned ? <Pin className="h-3.5 w-3.5 text-primary" /> : null}
          {showStatus ? <StatusBadge status={doc.status} /> : null}
        </span>
      </div>

      <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-6 text-on-surface transition-colors group-hover:text-primary">
        {doc.title}
      </h3>

      {doc.summary ? (
        <p className="mt-1.5 line-clamp-2 text-xs leading-6 text-on-surface-variant">{doc.summary}</p>
      ) : null}

      {tags.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map(({ tag }) => (
            <span
              key={tag.id}
              className="rounded-md bg-surface-container-high px-1.5 py-0.5 text-[10px] text-on-surface-variant"
            >
              #{tag.name}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex items-center gap-2 border-t border-outline-variant/50 pt-3 text-[11px] text-on-surface-variant">
        <span className="truncate">{doc.author.name}</span>
        <span className="text-outline-variant">·</span>
        <Clock className="h-3 w-3" />
        <span>{formatDate(doc.updatedAt)}</span>
        <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </Link>
  );
}
