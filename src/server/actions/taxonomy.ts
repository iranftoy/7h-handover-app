"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { categorySchema, fieldErrors } from "@/lib/validation";
import { makeTagSlug } from "@/lib/slug";

function back(params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(`/admin/taxonomy${qs ? `?${qs}` : ""}`);
}

function errorMessage(error: unknown, fallback = "操作失败，请重试") {
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
    return "名称或标识已存在，请更换";
  }
  return fallback;
}

function revalidateTaxonomy() {
  revalidatePath("/admin/taxonomy");
  revalidatePath("/");
  revalidatePath("/docs");
  revalidatePath("/admin/templates");
}

export async function createCategoryAction(formData: FormData) {
  await requireAdmin();
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    sortOrder: formData.get("sortOrder"),
  });
  if (!parsed.success) {
    back({ error: Object.values(fieldErrors(parsed.error))[0] ?? "请检查表单" });
  }
  const { name, slug, sortOrder } = parsed.data;
  try {
    await prisma.category.create({
      data: {
        name,
        slug: slug || `cat-${randomUUID().slice(0, 6)}`,
        sortOrder,
      },
    });
  } catch (error) {
    back({ error: errorMessage(error) });
  }
  revalidateTaxonomy();
  back({ ok: "分类已创建" });
}

export async function updateCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    sortOrder: formData.get("sortOrder"),
  });
  if (!id) back({ error: "缺少分类 ID" });
  if (!parsed.success) {
    back({ error: Object.values(fieldErrors(parsed.error))[0] ?? "请检查表单" });
  }
  try {
    await prisma.category.update({
      where: { id },
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug || `cat-${randomUUID().slice(0, 6)}`,
        sortOrder: parsed.data.sortOrder,
        active: formData.get("active") === "on",
      },
    });
  } catch (error) {
    back({ error: errorMessage(error) });
  }
  revalidateTaxonomy();
  back({ ok: "分类已更新" });
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) back({ error: "缺少分类 ID" });
  const count = await prisma.document.count({ where: { categoryId: id } });
  if (count > 0) {
    back({ error: `该分类下还有 ${count} 篇文档，请先移动或删除文档（或直接停用分类）` });
  }
  await prisma.category.delete({ where: { id } }).catch(() => null);
  revalidateTaxonomy();
  back({ ok: "分类已删除" });
}

export async function renameTagAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!id) back({ error: "缺少标签 ID" });
  if (!name || name.length > 20) back({ error: "标签名称需为 1-20 个字符" });
  try {
    await prisma.tag.update({ where: { id }, data: { name, slug: makeTagSlug(name) } });
  } catch (error) {
    back({ error: errorMessage(error) });
  }
  revalidateTaxonomy();
  revalidatePath("/docs");
  back({ ok: "标签已更新" });
}

export async function deleteTagAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) back({ error: "缺少标签 ID" });
  await prisma.tag.delete({ where: { id } }).catch(() => null);
  revalidateTaxonomy();
  revalidatePath("/docs");
  back({ ok: "标签已删除" });
}
