import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { FileSearch, SlidersHorizontal, X } from "lucide-react";
import { prisma } from "@/lib/db";
import { DOC_STATUS, PAGE_SIZE } from "@/lib/constants";
import { cn } from "@/lib/cn";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, Select } from "@/components/ui/surface";
import { DocCard } from "@/components/docs/doc-card";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "文档库" };

const docInclude = {
  category: true,
  cohort: true,
  author: { select: { name: true } },
  tags: { include: { tag: true } },
} satisfies Prisma.DocumentInclude;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (key: string) => {
    const value = sp[key];
    return Array.isArray(value) ? value[0] : value ?? "";
  };

  const q = str("q").trim();
  const category = str("category");
  const cohort = str("cohort");
  const tag = str("tag");
  const page = Math.max(1, Number(str("page")) || 1);

  const where: Prisma.DocumentWhereInput = { status: DOC_STATUS.PUBLISHED };
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { summary: { contains: q } },
      { content: { contains: q } },
      { author: { name: { contains: q } } },
      { tags: { some: { tag: { name: { contains: q } } } } },
    ];
  }
  if (category) where.category = { slug: category };
  if (cohort) where.cohortId = cohort;
  if (tag) where.tags = { some: { tag: { slug: tag } } };

  const [total, docs, categories, cohorts, tags] = await Promise.all([
    prisma.document.count({ where }),
    prisma.document.findMany({
      where,
      include: docInclude,
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.category.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    prisma.cohort.findMany({ orderBy: [{ sortOrder: "asc" }], select: { id: true, label: true } }),
    prisma.tag.findMany({
      orderBy: { documents: { _count: "desc" } },
      take: 14,
      include: {
        _count: { select: { documents: { where: { document: { status: DOC_STATUS.PUBLISHED } } } } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeFilters = [
    q ? { key: "q", label: `关键词：${q}` } : null,
    category
      ? { key: "category", label: `分类：${categories.find((c) => c.slug === category)?.name ?? category}` }
      : null,
    cohort ? { key: "cohort", label: `届别：${cohorts.find((c) => c.id === cohort)?.label ?? "未知"}` } : null,
    tag ? { key: "tag", label: `标签：${tags.find((t) => t.slug === tag)?.name ?? tag}` } : null,
  ].filter(Boolean) as { key: string; label: string }[];

  const removeParam = (key: string) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      if (k === key || k === "page") continue;
      if (typeof v === "string" && v) params.set(k, v);
    }
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-on-surface">文档库</h1>
        <p className="text-xs tabular-nums text-on-surface-variant">{total} 篇</p>
      </header>

      <form
        action="/"
        className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low p-2 sm:w-fit"
      >
        {q ? <input type="hidden" name="q" value={q} /> : null}
        {tag ? <input type="hidden" name="tag" value={tag} /> : null}
        {categories.length ? (
          <Select
            name="category"
            defaultValue={category}
            aria-label="按分类筛选"
            className="h-10 w-full min-w-0 rounded-lg text-xs sm:w-52"
          >
            <option value="">全部分类</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        ) : null}
        <Select
          name="cohort"
          defaultValue={cohort}
          aria-label="按届别筛选"
          className="h-10 w-full min-w-0 rounded-lg text-xs sm:w-52"
        >
          <option value="">全部届别</option>
          {cohorts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonClasses("filled", "sm", "h-10 w-full sm:w-auto")}>
          <SlidersHorizontal className="h-3.5 w-3.5" />
          筛选
        </button>
      </form>

      {tags.some((t) => t._count.documents > 0) ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {tags
            .filter((t) => t._count.documents > 0)
            .map((t) => (
              <Link
                key={t.id}
                href={`/?tag=${t.slug}`}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] transition-colors",
                  tag === t.slug
                    ? "border-primary bg-primary text-on-primary"
                    : "border-outline-variant/70 text-on-surface-variant hover:border-primary/40 hover:text-primary"
                )}
              >
                #{t.name}
                <span className="ml-1 opacity-60">{t._count.documents}</span>
              </Link>
            ))}
        </div>
      ) : null}

      {activeFilters.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeFilters.map((filter) => (
            <Link
              key={filter.key}
              href={removeParam(filter.key)}
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] text-primary hover:bg-primary/15"
            >
              {filter.label}
              <X className="h-3 w-3" />
            </Link>
          ))}
          <Link href="/" className="text-[11px] text-on-surface-variant underline-offset-2 hover:underline">
            清除全部
          </Link>
        </div>
      ) : null}

      {docs.length ? (
        <>
          <div className="stagger-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {docs.map((doc) => (
              <DocCard key={doc.id} doc={doc} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            basePath="/"
            query={{ q, category, cohort, tag }}
          />
        </>
      ) : (
        <EmptyState
          icon={<FileSearch className="h-10 w-10" />}
          title="没有找到匹配的文档"
          action={
            activeFilters.length ? (
              <Link href="/" className={buttonClasses("outlined")}>
                清除筛选
              </Link>
            ) : undefined
          }
        />
      )}
    </div>
  );
}
