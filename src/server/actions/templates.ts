"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fieldErrors, templateSchema } from "@/lib/validation";
import { makeTagSlug } from "@/lib/slug";
import type { ActionState } from "@/lib/action-state";

async function saveTemplate(id: string | null, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = templateSchema.safeParse({
    id: id ?? undefined,
    name: formData.get("name"),
    content: formData.get("content"),
    categoryId: formData.get("categoryId"),
    sortOrder: formData.get("sortOrder"),
  });

  if (!parsed.success) {
    return { error: "请检查表单内容", fieldErrors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  try {
    if (id) {
      await prisma.template.update({
        where: { id },
        data: {
          name: data.name,
          content: data.content,
          categoryId: data.categoryId || null,
          sortOrder: data.sortOrder,
        },
      });
    } else {
      await prisma.template.create({
        data: {
          name: data.name,
          slug: makeTagSlug(data.name),
          content: data.content,
          categoryId: data.categoryId || null,
          sortOrder: data.sortOrder,
        },
      });
    }
  } catch {
    return { error: "保存失败：模板名称可能已存在，请更换名称" };
  }

  revalidatePath("/admin/templates");
  revalidatePath("/docs/new");
  redirect(`/admin/templates?ok=${encodeURIComponent(id ? "模板已保存" : "模板已创建")}`);
}

export async function createTemplateAction(_prev: ActionState, formData: FormData) {
  return saveTemplate(null, formData);
}

export async function updateTemplateAction(_prev: ActionState, formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "缺少模板 ID" };
  return saveTemplate(id, formData);
}

export async function deleteTemplateAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/templates");
  await prisma.template.delete({ where: { id } }).catch(() => null);
  revalidatePath("/admin/templates");
  revalidatePath("/docs/new");
  redirect(`/admin/templates?ok=${encodeURIComponent("模板已删除")}`);
}
