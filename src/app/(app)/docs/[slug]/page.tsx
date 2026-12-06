import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  ChevronRight,
  FileText,
  Folder,
  GraduationCap,
  Info,
  PencilLine,
  Sparkles,
  UserRound,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { canEditDocument, canViewDocument, requireUser } from "@/lib/auth";
import { DOC_STATUS, DOC_STATUS_LABELS, DOC_STATUS_STYLES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { categoryIcon } from "@/lib/icons";
import { renderMarkdown } from "@/lib/markdown";
import { cn } from "@/lib/cn";
import { Card } from "@/components/ui/surface";
import { StatusBadge } from "@/components/ui/badge";
import { DocCard } from "@/components/docs/doc-card";
import { DocAdminBar } from "@/components/docs/doc-admin-bar";
import { MarkdownContent } from "@/components/docs/markdown-content";
import { MobileToc, TableOfContents } from "@/components/docs/toc";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const doc = await prisma.document.findUnique({ where: { slug }, select: { title: true, summary: true } });
  if (!doc) return { title: "文档不存在" };
  return { title: doc.title, description: doc.summary || undefined };
}

export default async function DocumentPage({
  params,
  searchParams,
}: Params & { searchParams: Promise<{ saved?: string; pending?: string }> }) {
  const { slug } = await params;
  const { saved, pending } = await searchParams;
  const user = await requireUser();

  const doc = await prisma.document.findUnique({
    where: { slug },
    include: {
      category: true,
      cohort: true,
      author: { select: { id: true, name: true } },
      tags: { include: { tag: true } },
      pendingEdit: {
        select: { id: true, editorId: true, editorName: true, rejected: true, reviewNote: true },
      },
    },
  });

  if (!doc || !canViewDocument(user, doc)) notFound();

  const isAdmin = user.role === "ADMIN";
  const canEdit = canEditDocument(user, doc);
  const canDelete = isAdmin || (doc.authorId === user.id && doc.status === DOC_STATUS.DRAFT);

  if (doc.status === DOC_STATUS.PUBLISHED) {
    await prisma.document.update({ where: { id: doc.id }, data: { viewCount: { increment: 1 } } });
  }

  const secretRecords = isAdmin ? await prisma.secret.findMany() : [];
  const secrets = Object.fromEntries(secretRecords.map((secret) => [secret.key, secret.value]));
  const { html, headings } = await renderMarkdown(doc.content, {
    secrets,
    canViewSecrets: isAdmin,
  });
  const CategoryIcon = categoryIcon(doc.category?.icon ?? "folder");

  const related = doc.categoryId
    ? await prisma.document.findMany({
        where: {
          status: DOC_STATUS.PUBLISHED,
          categoryId: doc.categoryId,
          id: { not: doc.id },
        },
        include: {
          category: true,
          cohort: true,
          author: { select: { name: true } },
          tags: { include: { tag: true } },
        },
        orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
        take: 3,
      })
    : [];

  return (
    <div className="mx-auto max-w-6xl">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant" aria-label="面包屑">
        <Link href="/" className="hover:text-primary">
          文档库
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-outline-variant" />
        {doc.category ? (
          <>
            <Link href={`/?category=${doc.category.slug}`} className="hover:text-primary">
              {doc.category.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-outline-variant" />
          </>
        ) : null}
        <span className="max-w-[60vw] truncate text-on-surface">{doc.title}</span>
      </nav>

      <div className="mt-5 flex flex-col gap-8 xl:flex-row">
        <article className="min-w-0 flex-1">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              {doc.category ? (
                <Link
                  href={`/?category=${doc.category.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-primary/15"
                >
                  <CategoryIcon className="h-3.5 w-3.5" />
                  {doc.category.name}
                </Link>
              ) : null}
              {doc.cohort ? (
                <Link
                  href={`/?cohort=${doc.cohort.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] text-on-surface-variant hover:text-on-surface"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  {doc.cohort.label}
                </Link>
              ) : null}
              {doc.status !== DOC_STATUS.PUBLISHED ? <StatusBadge status={doc.status} /> : null}
              {doc.pinned ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-container px-2.5 py-1 text-[11px] text-on-tertiary-container">
                  <Sparkles className="h-3 w-3" />
                  置顶
                </span>
              ) : null}
            </div>

            <h1 className="mt-4 text-2xl font-semibold leading-snug tracking-tight text-on-surface sm:text-3xl">
              {doc.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-container text-[10px] font-semibold text-on-primary-container">
                  {doc.author.name.slice(0, 1)}
                </span>
                <span className="font-medium text-on-surface">{doc.author.name}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" />
                {formatDate(doc.publishedAt ?? doc.createdAt)}
              </span>
            </div>

            <div className="mt-4">
              <DocAdminBar
                docId={doc.id}
                slug={doc.slug}
                status={doc.status}
                pinned={doc.pinned}
                isAdmin={isAdmin}
                canEdit={canEdit}
                canDelete={canDelete}
              />
            </div>
          </header>

          {saved === "1" || saved === "submitted" ? (
            <div className="mt-5 rounded-xl bg-success-container/70 px-4 py-3 text-xs text-on-success-container">
              {saved === "submitted" ? "已提交审核。" : "已保存。"}
            </div>
          ) : null}

          {pending === "1" ? (
            <div className="mt-5 rounded-xl bg-warning-container/70 px-4 py-3 text-xs text-on-warning-container">
              修改稿已提交审核。
            </div>
          ) : null}

          {doc.pendingEdit &&
          (!doc.pendingEdit.rejected || doc.pendingEdit.editorId === user.id) ? (
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl bg-warning-container/70 px-4 py-3 text-xs text-on-warning-container">
              {doc.pendingEdit.rejected ? (
                <>
                  <span>
                    修改稿被退回
                    {doc.pendingEdit.reviewNote ? `：${doc.pendingEdit.reviewNote}` : ""}
                  </span>
                  <Link
                    href={`/docs/${doc.slug}/edit`}
                    className="font-medium underline underline-offset-2"
                  >
                    继续修改
                  </Link>
                </>
              ) : (
                <>
                  <span>
                    {isAdmin
                      ? `有修改稿待审核（${doc.pendingEdit.editorName}）`
                      : doc.pendingEdit.editorId === user.id
                        ? "你的修改稿正在审核"
                        : "有修改稿待审核"}
                  </span>
                  {isAdmin ? (
                    <Link
                      href="/admin/review"
                      className="font-medium underline underline-offset-2"
                    >
                      去审核
                    </Link>
                  ) : doc.pendingEdit.editorId === user.id ? (
                    <Link
                      href={`/docs/${doc.slug}/edit`}
                      className="font-medium underline underline-offset-2"
                    >
                      继续编辑
                    </Link>
                  ) : null}
                </>
              )}
            </div>
          ) : null}

          {doc.status !== DOC_STATUS.PUBLISHED ? (
            <div
              className={cn(
                "mt-4 flex items-start gap-2 rounded-xl px-4 py-3 text-xs leading-5",
                doc.status === DOC_STATUS.PENDING
                  ? "bg-warning-container/80 text-on-warning-container"
                  : "bg-surface-container-high text-on-surface-variant"
              )}
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {doc.status === DOC_STATUS.PENDING
                  ? "本文待审核。"
                  : doc.status === DOC_STATUS.ARCHIVED
                    ? "本文已归档。"
                    : "这是一篇草稿。"}
                {doc.reviewNote && (isAdmin || doc.authorId === user.id)
                  ? ` 审核备注：${doc.reviewNote}`
                  : ""}
              </span>
            </div>
          ) : null}

          {doc.summary ? (
            <p className="mt-5 text-sm leading-7 text-on-surface-variant">{doc.summary}</p>
          ) : null}

          <div className="mt-4 xl:hidden">
            <MobileToc items={headings} />
          </div>

          <Card className="mt-4 p-5 sm:p-8">
            {doc.content.trim() ? (
              <MarkdownContent html={html} />
            ) : (
              <p className="text-sm text-on-surface-variant">暂无正文。</p>
            )}
          </Card>

          {doc.tags.length ? (
            <div className="mt-5 flex flex-wrap items-center gap-1.5">
              {doc.tags.map(({ tag }) => (
                <Link
                  key={tag.id}
                  href={`/?tag=${tag.slug}`}
                  className="rounded-full border border-outline-variant/70 px-2.5 py-1 text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          ) : null}

          <Card className="mt-6 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
              <FileText className="h-4 w-4 text-primary" />
              文档信息
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <InfoRow icon={<Folder className="h-3.5 w-3.5" />} label="分类" value={doc.category?.name ?? "未分类"} />
              <InfoRow
                icon={<GraduationCap className="h-3.5 w-3.5" />}
                label="届别"
                value={doc.cohort?.label ?? "未指定"}
              />
              <InfoRow icon={<UserRound className="h-3.5 w-3.5" />} label="作者" value={doc.author.name} />
              <InfoRow
                icon={<CalendarDays className="h-3.5 w-3.5" />}
                label="发布时间"
                value={formatDate(doc.publishedAt)}
              />
              <InfoRow
                icon={<PencilLine className="h-3.5 w-3.5" />}
                label="最近更新"
                value={formatDate(doc.updatedAt)}
              />
              <InfoRow
                icon={<Info className="h-3.5 w-3.5" />}
                label="文档状态"
                value={DOC_STATUS_LABELS[doc.status] ?? doc.status}
                className={DOC_STATUS_STYLES[doc.status]}
              />
            </dl>
          </Card>

          {related.length ? (
            <section className="mt-10">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-on-surface">相关文档</h2>
                <Link href={`/?category=${doc.category?.slug ?? ""}`} className="text-xs text-primary hover:underline">
                  更多
                </Link>
              </div>
              <div className="stagger-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {related.map((item) => (
                  <DocCard key={item.id} doc={item} />
                ))}
              </div>
            </section>
          ) : null}
        </article>

        <TableOfContents items={headings} />
      </div>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="inline-flex items-center gap-1.5 text-on-surface-variant">
        {icon}
        {label}
      </dt>
      <dd className={cn("rounded-md px-1.5 py-0.5 text-right font-medium text-on-surface", className)}>{value}</dd>
    </div>
  );
}
