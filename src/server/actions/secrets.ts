"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fieldErrors, secretSchema, secretUpdateSchema } from "@/lib/validation";

function back(params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(`/admin/secrets${qs ? `?${qs}` : ""}`);
}

function errorMessage(error: unknown, fallback = "操作失败，请重试") {
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
    return "该 secret 标识已存在";
  }
  return fallback;
}

function revalidateSecrets() {
  revalidatePath("/admin/secrets");
  revalidatePath("/", "layout");
}

export async function createSecretAction(formData: FormData) {
  const user = await requireAdmin();
  const parsed = secretSchema.safeParse({
    key: formData.get("key"),
    label: formData.get("label"),
    value: formData.get("value"),
  });
  if (!parsed.success) {
    back({ error: Object.values(fieldErrors(parsed.error))[0] ?? "请检查表单" });
  }

  try {
    await prisma.secret.create({
      data: {
        key: parsed.data.key,
        label: parsed.data.label,
        value: parsed.data.value,
        updatedBy: user.name,
      },
    });
  } catch (error) {
    back({ error: errorMessage(error) });
  }

  revalidateSecrets();
  back({ ok: "Secret 已创建" });
}

export async function updateSecretAction(formData: FormData) {
  const user = await requireAdmin();
  const parsed = secretUpdateSchema.safeParse({
    id: formData.get("id"),
    label: formData.get("label"),
    value: formData.get("value"),
  });
  if (!parsed.success) {
    back({ error: Object.values(fieldErrors(parsed.error))[0] ?? "请检查表单" });
  }

  try {
    await prisma.secret.update({
      where: { id: parsed.data.id },
      data: {
        label: parsed.data.label,
        value: parsed.data.value,
        updatedBy: user.name,
      },
    });
  } catch (error) {
    back({ error: errorMessage(error, "Secret 不存在或更新失败") });
  }

  revalidateSecrets();
  back({ ok: "Secret 已更新" });
}

export async function deleteSecretAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) back({ error: "缺少 secret id" });

  try {
    await prisma.secret.delete({ where: { id } });
  } catch (error) {
    back({ error: errorMessage(error, "Secret 不存在或删除失败") });
  }

  revalidateSecrets();
  back({ ok: "Secret 已删除" });
}
