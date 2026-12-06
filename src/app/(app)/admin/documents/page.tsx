import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { FileText, Pin, PinOff, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DOC_STATUS, DOC_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { archiveDocumentAction, deleteDocumentAction, togglePinAction } from "@/server/actions/documents";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, Input, Select } from "@/components/ui/surface";
import { StatusBadge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "文档管理" };

export default async function AdminDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const str = (key: string) => {
    const value = sp[key];
    return Array.isArray(value) ? value[0] : value ?? "";
  };

  const q = str("q").trim();
  const status = Object.values(DOC_STATUS).includes(str("status") as never) ? str("status") : "";
  const category = str("category");
  const page = Math.max(1, Number(str("page")) || 1);
  const pageSize = 20;

  const where: Prisma.DocumentWhereInput = {};
  if (status) where.status = status;
  if (category) where.category = { slug: category };
  if (q) {
    where.OR = [{ title: { contains: q } }, { author: { name: { contains: q } } }];
  }

  const [docs, total, categories, statusGroups] = await Promise.all([
    prisma.document.findMany({
      where,
      include: {
        category: { select: { name: true, slug: true } },
        cohort: { select: { label: true } },
        author: { select: { name: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.document.count({ where }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    prisma.document.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const counts = Object.fromEntries(statusGroups.map((group) => [group.status, group._count._all])) as Record<string, number>;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-on-surface">文档管理</h1>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.values(DOC_STATUS).map((item) => (
          <Link
            key={item}
            href={`/admin/documents${item === status ? "" : `?status=${item}`}`}
            className={`rounded-xl border px-3 py-2 transition-colors ${
              item === status ? "border-primary bg-primary/10" : "border-outline-variant/70 bg-surface-container-low hover:border-primary/40"
            }`}
          >
            <p className="text-[11px] text-on-surface-variant">{DOC_STATUS_LABELS[item]}</p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums text-on-surface">{counts[item] ?? 0}</p>
          </Link>
        ))}
      </div>

      <form action="/admin/documents" className="flex flex-wrap items-center gap-2 rounded-lg border border-outline-variant/70 bg-surface-container-low p-3">
        <Input name="q" defaultValue={q} placeholder="搜索标题或作者" className="h-10 w-full sm:w-60" />
        <Select name="status" defaultValue={status} className="h-10 w-full sm:w-auto sm:min-w-[110px]" aria-label="状态">
          <option value="">全部状态</option>
          {Object.values(DOC_STATUS).map((item) => (
            <option key={item} value={item}>
              {DOC_STATUS_LABELS[item]}
            </option>
          ))}
        </Select>
        <Select name="category" defaultValue={category} className="h-10 w-full sm:w-auto sm:min-w-[120px]" aria-label="分类">
          <option value="">全部分类</option>
          {categories.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonClasses("tonal", "sm", "h-10 w-full sm:w-auto")}>
          筛选
        </button>
        <Link href="/admin/documents" className="text-xs text-on-surface-variant hover:text-primary">
          重置
        </Link>
        <span className="text-xs tabular-nums text-on-surface-variant sm:ml-auto">共 {total} 篇</span>
      </form>

      {docs.length ? (
        <ul className="divide-y divide-outline-variant/50 rounded-lg border border-outline-variant/70 bg-surface-container-low">
          {docs.map((doc) => (
            <li key={doc.id} className="p-3">
              <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link href={`/docs/${doc.slug}`} className="line-clamp-2 font-medium text-on-surface hover:text-primary">
                      {doc.title}
                    </Link>
                    {doc.pinned ? <span className="text-[10px] text-primary">置顶</span> : null}
                    <StatusBadge status={doc.status} />
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-on-surface-variant">
                    <span>{doc.category?.name ?? "未分类"}</span>
                    <span>{doc.cohort?.label ?? "未指定"}</span>
                    <span>{doc.author.name}</span>
                    <span>{formatDate(doc.updatedAt)}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Link href={`/docs/${doc.slug}/edit`} className="rounded-lg px-2 py-1 text-primary hover:bg-primary/10">
                    编辑
                  </Link>

                  <form action={togglePinAction}>
                    <input type="hidden" name="docId" value={doc.id} />
                    <button
                      type="submit"
                      title={doc.pinned ? "取消置顶" : "置顶"}
                      className="rounded-lg p-1.5 text-on-surface-variant hover:bg-on-surface/5 hover:text-primary"
                    >
                      {doc.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                    </button>
                  </form>

                  {doc.status !== DOC_STATUS.ARCHIVED ? (
                    <form action={archiveDocumentAction}>
                      <input type="hidden" name="docId" value={doc.id} />
                      <button type="submit" title="归档" className="rounded-lg px-2 py-1 text-on-surface-variant hover:bg-on-surface/5">
                        归档
                      </button>
                    </form>
                  ) : null}

                  <form action={deleteDocumentAction}>
                    <input type="hidden" name="docId" value={doc.id} />
                    <input type="hidden" name="redirectTo" value="/admin/documents" />
                    <ConfirmButton
                      message={`确定永久删除《${doc.title}》吗？该操作不可恢复。`}
                      className="rounded-lg p-1.5 text-error hover:bg-error-container"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </ConfirmButton>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={<FileText className="h-10 w-10" />} title="没有符合条件的文档" />
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/documents"
        query={{ q, status, category }}
      />
    </div>
  );
}
