import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TemplateEditor } from "@/components/admin/template-editor";

export const metadata: Metadata = { title: "新建模板" };

export default async function NewTemplatePage() {
  await requireAdmin();
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });
  return <TemplateEditor categories={categories} />;
}
