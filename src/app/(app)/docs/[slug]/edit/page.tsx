import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canEditDocument, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DocumentEditor } from "@/components/editor/document-editor";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const doc = await prisma.document.findUnique({ where: { slug }, select: { title: true } });
  return { title: doc ? `编辑 · ${doc.title}` : "编辑文档" };
}

export default async function EditDocumentPage({ params }: Params) {
  const user = await requireUser();
  const { slug } = await params;

  const doc = await prisma.document.findUnique({
    where: { slug },
    include: { tags: { include: { tag: true } }, pendingEdit: true },
  });

  if (!doc || !canEditDocument(user, doc)) notFound();

  const isAdmin = user.role === "ADMIN";
  const pending = !isAdmin && doc.pendingEdit?.editorId === user.id ? doc.pendingEdit : null;

  const [categories, templates] = await Promise.all([
    prisma.category.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.template.findMany({
      orderBy: [{ sortOrder: "asc" }],
      select: { id: true, name: true, content: true },
    }),
  ]);

  return (
    <DocumentEditor
      mode="edit"
      isAdmin={isAdmin}
      backHref={`/docs/${doc.slug}`}
      categories={categories}
      templates={templates}
      initial={{
        id: doc.id,
        title: pending?.title ?? doc.title,
        summary: pending?.summary ?? doc.summary,
        content: pending?.content ?? doc.content,
        categoryId: (pending ? pending.categoryId : doc.categoryId) ?? "",
        tags: (pending
          ? (JSON.parse(pending.tags) as string[])
          : doc.tags.map(({ tag }) => tag.name)
        ).join("，"),
        status: doc.status,
        pending: Boolean(pending),
        pendingRejected: Boolean(pending?.rejected),
      }}
    />
  );
}
