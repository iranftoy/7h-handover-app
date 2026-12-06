import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DOC_STATUS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { plainText } from "@/lib/toc";
import {
  approvePendingEditAction,
  publishDocumentAction,
  rejectDocumentAction,
  rejectPendingEditAction,
} from "@/server/actions/documents";
import { Card, EmptyState, Textarea } from "@/components/ui/surface";
import { StatusBadge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/admin/confirm-button";

export const metadata: Metadata = { title: "审核" };

export default async function ReviewPage() {
  await requireAdmin();

  const [pending, edits] = await Promise.all([
    prisma.document.findMany({
      where: { status: DOC_STATUS.PENDING },
      include: {
        author: { select: { name: true } },
        category: { select: { name: true } },
        cohort: { select: { label: true } },
      },
      orderBy: { updatedAt: "asc" },
    }),
    prisma.pendingEdit.findMany({
      where: { rejected: false },
      include: {
        document: {
          select: { id: true, slug: true, title: true, status: true, author: { select: { name: true } } },
        },
      },
      orderBy: { updatedAt: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-on-surface">
          审核
          <span className="rounded-full bg-warning-container px-2.5 py-0.5 text-xs font-medium tabular-nums text-on-warning-container">
            {pending.length + edits.length}
          </span>
        </h1>
        <Link href="/admin/documents" className="text-xs text-primary hover:underline">
          文档管理
        </Link>
      </header>

      {pending.length ? (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-on-surface">新文档</h2>
          {pending.map((doc) => (
            <Card key={doc.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-on-surface-variant">
                <StatusBadge status={doc.status} />
                {doc.category ? (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">{doc.category.name}</span>
                ) : null}
                {doc.cohort ? <span>{doc.cohort.label}</span> : null}
                <span>{doc.author.name}</span>
                <span>{formatDateTime(doc.updatedAt)}</span>
              </div>

              <h3 className="mt-2">
                <Link href={`/docs/${doc.slug}`} className="text-lg font-semibold text-on-surface hover:text-primary">
                  {doc.title}
                </Link>
              </h3>
              {doc.summary ? <p className="mt-1 text-xs text-on-surface-variant">{doc.summary}</p> : null}
              <p className="mt-2 line-clamp-4 whitespace-pre-line rounded-xl bg-surface-container px-3 py-2 text-xs leading-6 text-on-surface-variant">
                {plainText(doc.content).slice(0, 400)}
              </p>

              <div className="mt-3 flex flex-wrap items-end gap-2">
                <form action={publishDocumentAction} className="flex min-w-[260px] flex-1 flex-wrap items-end gap-2">
                  <input type="hidden" name="docId" value={doc.id} />
                  <Textarea
                    name="reviewNote"
                    rows={1}
                    placeholder="审核意见"
                    aria-label="审核意见"
                    className="min-h-9 flex-1 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-full bg-primary px-4 text-xs font-medium text-on-primary hover:bg-primary/90"
                  >
                    通过
                  </button>
                </form>

                <Link
                  href={`/docs/${doc.slug}`}
                  className="inline-flex h-9 items-center rounded-full border border-outline-variant px-4 text-xs text-on-surface hover:bg-on-surface/5"
                >
                  预览
                </Link>

                <form action={rejectDocumentAction}>
                  <input type="hidden" name="docId" value={doc.id} />
                  <ConfirmButton
                    message="确定退回这篇文档吗？"
                    className="inline-flex h-9 items-center rounded-full border border-outline-variant px-4 text-xs text-on-surface-variant hover:bg-on-surface/5"
                  >
                    退回
                  </ConfirmButton>
                </form>
              </div>
            </Card>
          ))}
        </section>
      ) : null}

      {edits.length ? (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold text-on-surface">修改稿</h2>
          {edits.map((edit) => (
            <Card key={edit.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-on-surface-variant">
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">修改稿</span>
                <span>{edit.editorName}</span>
                <span>{formatDateTime(edit.updatedAt)}</span>
                <Link href={`/docs/${edit.document.slug}`} className="text-primary hover:underline">
                  原文档
                </Link>
              </div>

              <h3 className="mt-2 text-lg font-semibold text-on-surface">{edit.title}</h3>
              {edit.summary ? <p className="mt-1 text-xs text-on-surface-variant">{edit.summary}</p> : null}

              <details className="mt-2">
                <summary className="cursor-pointer text-xs text-on-surface-variant">查看修改内容</summary>
                <pre className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-surface-container px-3 py-2 text-xs leading-6 text-on-surface-variant">
                  {edit.content}
                </pre>
              </details>

              <div className="mt-3 flex flex-wrap items-end gap-2">
                <form action={approvePendingEditAction} className="flex min-w-[260px] flex-1 flex-wrap items-end gap-2">
                  <input type="hidden" name="pendingId" value={edit.id} />
                  <Textarea
                    name="reviewNote"
                    rows={1}
                    placeholder="审核意见"
                    aria-label="审核意见"
                    className="min-h-9 flex-1 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-full bg-primary px-4 text-xs font-medium text-on-primary hover:bg-primary/90"
                  >
                    通过
                  </button>
                </form>

                <form action={rejectPendingEditAction}>
                  <input type="hidden" name="pendingId" value={edit.id} />
                  <ConfirmButton
                    message="确定退回这份修改稿吗？原文档将保持不变。"
                    className="inline-flex h-9 items-center rounded-full border border-outline-variant px-4 text-xs text-on-surface-variant hover:bg-on-surface/5"
                  >
                    退回
                  </ConfirmButton>
                </form>
              </div>
            </Card>
          ))}
        </section>
      ) : null}

      {!pending.length && !edits.length ? (
        <EmptyState icon={<Inbox className="h-10 w-10" />} title="暂无待审核内容" />
      ) : null}
    </div>
  );
}
