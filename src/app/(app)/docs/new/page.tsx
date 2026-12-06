import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DocumentEditor } from "@/components/editor/document-editor";

export const metadata: Metadata = { title: "新建文档" };

export default async function NewDocumentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const templateSlug = typeof sp.template === "string" ? sp.template : "";
  const presetCategory = typeof sp.category === "string" ? sp.category : "";

  const [categories, templates] = await Promise.all([
    prisma.category.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.template.findMany({
      orderBy: [{ sortOrder: "asc" }],
      select: { id: true, name: true, content: true, categoryId: true, slug: true },
    }),
  ]);

  const template =
    templates.find((item) => item.slug === templateSlug || item.name === templateSlug) ?? null;

  return (
    <DocumentEditor
      mode="create"
      isAdmin={user.role === "ADMIN"}
      backHref="/"
      categories={categories}
      templates={templates.map(({ id, name, content }) => ({ id, name, content }))}
      initial={{
        id: "",
        title: "",
        summary: "",
        content: template?.content ?? "",
        categoryId: presetCategory || template?.categoryId || "",
        tags: "",
        status: "DRAFT",
      }}
    />
  );
}
