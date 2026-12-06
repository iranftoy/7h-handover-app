import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TemplateEditor } from "@/components/admin/template-editor";

type Params = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "编辑模板" };

export default async function EditTemplatePage({ params }: Params) {
  await requireAdmin();
  const { id } = await params;

  const [template, categories] = await Promise.all([
    prisma.template.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!template) notFound();

  return (
    <TemplateEditor
      categories={categories}
      template={{
        id: template.id,
        name: template.name,
        content: template.content,
        categoryId: template.categoryId ?? "",
        sortOrder: template.sortOrder,
      }}
    />
  );
}
