"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { canEditDocument, requireUser } from "@/lib/auth";
import { DOC_STATUS } from "@/lib/constants";
import { makeDocumentSlug } from "@/lib/slug";
import { documentSchema, fieldErrors, parseTags } from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";

function str(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

async function ensureTags(names: string[]) {
  const ids: string[] = [];
  for (const name of names) {
    const existing = await prisma.tag.findUnique({ where: { name } });
    if (existing) {
      ids.push(existing.id);
      continue;
    }
    const suffix = Math.random().toString(36).slice(2, 7);
    const created = await prisma.tag.create({
      data: {
        name,
        slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "tag"}-${suffix}`,
      },
    });
    ids.push(created.id);
  }
  return ids;
}

function revalidateDoc(slug?: string) {
  revalidatePath("/");
  revalidatePath("/admin/documents");
  revalidatePath("/admin/review");
  if (slug) revalidatePath(`/docs/${slug}`);
}

function autoSummary(content: string) {
  return content
    .replace(/[#>*`\-[\]|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

async function saveDocument(id: string | null, formData: FormData): Promise<ActionState> {
  const user = await requireUser();

  const parsed = documentSchema.safeParse({
    id: id ?? undefined,
    title: str(formData.get("title")),
    summary: str(formData.get("summary")),
    content: typeof formData.get("content") === "string" ? String(formData.get("content")) : "",
    categoryId: str(formData.get("categoryId")),
    tags: str(formData.get("tags")),
  });

  if (!parsed.success) {
    return { ok: false, error: "请检查表单内容", fieldErrors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const intent = str(formData.get("intent")) || "save";
  const isAdmin = user.role === "ADMIN";

  if (intent !== "save" && data.content.trim().length === 0) {
    return { ok: false, error: "提交审核前请先填写正文内容", fieldErrors: { content: "正文不能为空" } };
  }

  const existing = id ? await prisma.document.findUnique({ where: { id } }) : null;
  if (id && !existing) return { ok: false, error: "文档不存在或已被删除" };
  if (existing && !canEditDocument(user, existing)) {
    return { ok: false, error: "你没有权限编辑这篇文档" };
  }

  const tags = parseTags(data.tags);
  const summary = data.summary || autoSummary(data.content);

  // 普通成员修改已发布文档：写入修改稿，线上保留原版本，等管理员审核
  if (existing && !isAdmin && existing.status === DOC_STATUS.PUBLISHED) {
    if (data.content.trim().length === 0) {
      return { ok: false, error: "修改稿需要正文内容", fieldErrors: { content: "正文不能为空" } };
    }

    await prisma.pendingEdit.upsert({
      where: { documentId: existing.id },
      create: {
        documentId: existing.id,
        editorId: user.id,
        editorName: user.name,
        title: data.title,
        summary,
        content: data.content,
        categoryId: data.categoryId || null,
        tags: JSON.stringify(tags),
        rejected: false,
        reviewNote: null,
      },
      update: {
        editorId: user.id,
        editorName: user.name,
        title: data.title,
        summary,
        content: data.content,
        categoryId: data.categoryId || null,
        tags: JSON.stringify(tags),
        rejected: false,
        reviewNote: null,
      },
    });

    revalidateDoc(existing.slug);
    redirect(`/docs/${existing.slug}?pending=1`);
  }

  let status = existing?.status ?? DOC_STATUS.DRAFT;
  if (intent === "submit") status = DOC_STATUS.PENDING;
  if (intent === "publish" && isAdmin) status = DOC_STATUS.PUBLISHED;

  const payload = {
    title: data.title,
    summary,
    content: data.content,
    categoryId: data.categoryId || null,
    cohortId: existing?.cohortId ?? user.cohortId ?? null,
    status,
    publishedAt:
      status === DOC_STATUS.PUBLISHED ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
  };

  const tagIds = await ensureTags(tags);

  const doc = existing
    ? await prisma.$transaction(async (tx) => {
        await tx.documentTag.deleteMany({ where: { documentId: existing.id } });
        if (status === DOC_STATUS.PUBLISHED) {
          await tx.pendingEdit.deleteMany({ where: { documentId: existing.id } });
        }
        return tx.document.update({
          where: { id: existing.id },
          data: {
            ...payload,
            tags: { create: tagIds.map((tagId) => ({ tagId })) },
          },
        });
      })
    : await prisma.document.create({
        data: {
          ...payload,
          slug: makeDocumentSlug(data.title),
          authorId: user.id,
          tags: { create: tagIds.map((tagId) => ({ tagId })) },
        },
      });

  if (status === DOC_STATUS.PUBLISHED && existing?.status !== DOC_STATUS.PUBLISHED) {
    await prisma.documentRevision.create({
      data: {
        documentId: doc.id,
        title: doc.title,
        content: doc.content,
        editorName: user.name,
        note: "发布快照",
      },
    });
  }

  revalidateDoc(doc.slug);
  redirect(`/docs/${doc.slug}?saved=${intent === "submit" ? "submitted" : "1"}`);
}

export async function createDocumentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return saveDocument(null, formData);
}

export async function updateDocumentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = str(formData.get("id"));
  if (!id) return { ok: false, error: "缺少文档 ID" };
  return saveDocument(id, formData);
}

export async function publishDocumentAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return;

  const id = str(formData.get("docId"));
  const note = str(formData.get("reviewNote"));
  if (!id) return;

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return;

  await prisma.$transaction([
    prisma.document.update({
      where: { id },
      data: {
        status: DOC_STATUS.PUBLISHED,
        publishedAt: doc.publishedAt ?? new Date(),
        reviewNote: note || null,
      },
    }),
    prisma.documentRevision.create({
      data: {
        documentId: id,
        title: doc.title,
        content: doc.content,
        editorName: user.name,
        note: "发布快照",
      },
    }),
  ]);

  revalidateDoc(doc.slug);
}

export async function rejectDocumentAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return;
  const id = str(formData.get("docId"));
  if (!id) return;

  const doc = await prisma.document.update({
    where: { id },
    data: { status: DOC_STATUS.DRAFT, reviewNote: str(formData.get("reviewNote")) || "退回修改" },
  });
  revalidateDoc(doc.slug);
  redirect("/admin/review?ok=rejected");
}

export async function approvePendingEditAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return;
  const id = str(formData.get("pendingId"));
  const note = str(formData.get("reviewNote"));
  if (!id) return;

  const pending = await prisma.pendingEdit.findUnique({
    where: { id },
    include: { document: true },
  });
  if (!pending) return;

  const tagNames = parseTags((JSON.parse(pending.tags) as string[]).join(","));
  const tagIds = await ensureTags(tagNames);

  await prisma.$transaction(async (tx) => {
    await tx.documentTag.deleteMany({ where: { documentId: pending.documentId } });
    await tx.document.update({
      where: { id: pending.documentId },
      data: {
        title: pending.title,
        summary: pending.summary,
        content: pending.content,
        categoryId: pending.categoryId,
        status: DOC_STATUS.PUBLISHED,
        publishedAt: pending.document.publishedAt ?? new Date(),
        reviewNote: note || "修改稿已通过",
        tags: { create: tagIds.map((tagId) => ({ tagId })) },
      },
    });
    await tx.pendingEdit.delete({ where: { id: pending.id } });
    await tx.documentRevision.create({
      data: {
        documentId: pending.documentId,
        title: pending.title,
        content: pending.content,
        editorName: pending.editorName,
        note: note || "修改稿发布",
      },
    });
  });

  revalidateDoc(pending.document.slug);
  redirect(`/docs/${pending.document.slug}?saved=1`);
}

export async function rejectPendingEditAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return;
  const id = str(formData.get("pendingId"));
  if (!id) return;
  const note = str(formData.get("reviewNote")) || "退回修改";

  const pending = await prisma.pendingEdit.update({
    where: { id },
    data: { rejected: true, reviewNote: note },
    include: { document: { select: { slug: true } } },
  });
  revalidatePath("/admin/review");
  revalidatePath(`/docs/${pending.document.slug}`);
  redirect("/admin/review?ok=rejected");
}

export async function archiveDocumentAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return;
  const id = str(formData.get("docId"));
  if (!id) return;

  const doc = await prisma.document.update({
    where: { id },
    data: { status: DOC_STATUS.ARCHIVED },
  });
  await prisma.pendingEdit.deleteMany({ where: { documentId: id } });
  revalidateDoc(doc.slug);
}

export async function deleteDocumentAction(formData: FormData) {
  const user = await requireUser();
  const id = str(formData.get("docId"));
  const redirectTo = str(formData.get("redirectTo")) || "/";
  if (!id) return;

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return;

  const allowed = user.role === "ADMIN" || (doc.authorId === user.id && doc.status === DOC_STATUS.DRAFT);
  if (!allowed) return;

  await prisma.document.delete({ where: { id } });
  revalidateDoc(doc.slug);
  redirect(redirectTo);
}

export async function togglePinAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return;
  const id = str(formData.get("docId"));
  if (!id) return;

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return;
  await prisma.document.update({ where: { id }, data: { pinned: !doc.pinned } });
  revalidateDoc(doc.slug);
}
