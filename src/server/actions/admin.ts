"use server";

import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { fieldErrors, inviteSchema, memberSchema } from "@/lib/validation";

function back(path: string, params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(`${path}${qs ? `?${qs}` : ""}`);
}

function message(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
    return "账号已存在";
  }
  return fallback;
}

export async function createMemberAction(formData: FormData) {
  await requireAdmin();
  const parsed = memberSchema.safeParse({
    username: formData.get("username"),
    name: formData.get("name"),
    password: formData.get("password"),
    role: formData.get("role"),
    cohortId: formData.get("cohortId"),
  });
  if (!parsed.success) {
    return back("/admin/members", { error: Object.values(fieldErrors(parsed.error))[0] ?? "请检查表单" });
  }

  try {
    const passwordHash = await hash(parsed.data.password, 10);
    await prisma.user.create({
      data: {
        username: parsed.data.username,
        name: parsed.data.name,
        passwordHash,
        role: parsed.data.role,
        cohortId: parsed.data.cohortId || null,
        active: true,
      },
    });
  } catch (error) {
    return back("/admin/members", { error: message(error, "创建成员失败") });
  }

  revalidatePath("/admin/members");
  return back("/admin/members", { ok: `已创建 ${parsed.data.username}` });
}

export async function updateMemberAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return back("/admin/members", { error: "缺少成员 ID" });
  if (id === admin.id) {
    return back("/admin/members", { error: "不能修改自己的角色或停用自己的账号，请让另一位管理员操作" });
  }

  const role = String(formData.get("role") ?? "MEMBER") === "ADMIN" ? "ADMIN" : "MEMBER";
  const active = formData.get("active") === "on";
  const cohortId = String(formData.get("cohortId") ?? "") || null;

  try {
    await prisma.user.update({ where: { id }, data: { role, active, cohortId } });
  } catch (error) {
    return back("/admin/members", { error: message(error, "更新成员失败") });
  }

  revalidatePath("/admin/members");
  return back("/admin/members", { ok: "成员信息已更新" });
}

export async function resetMemberPasswordAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!id) return back("/admin/members", { error: "缺少成员 ID" });
  if (password.length < 8 || password.length > 72) {
    return back("/admin/members", { error: "新密码需为 8-72 位" });
  }

  try {
    const passwordHash = await hash(password, 10);
    await prisma.user.update({ where: { id }, data: { passwordHash } });
  } catch {
    return back("/admin/members", { error: "重置密码失败" });
  }

  revalidatePath("/admin/members");
  return back("/admin/members", { ok: "密码已重置" });
}

export async function createInviteAction(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = inviteSchema.safeParse({
    role: formData.get("role"),
    maxUses: formData.get("maxUses"),
    note: formData.get("note"),
    expiresInDays: formData.get("expiresInDays"),
  });
  if (!parsed.success) {
    return back("/admin/invites", { error: Object.values(fieldErrors(parsed.error))[0] ?? "请检查表单" });
  }

  const { role, maxUses, note, expiresInDays } = parsed.data;
  const code = `7H-${randomBytes(4).toString("hex").toUpperCase()}`;
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

  try {
    await prisma.inviteCode.create({
      data: { code, role, maxUses, note, expiresAt, createdById: admin.id },
    });
  } catch (error) {
    return back("/admin/invites", { error: message(error, "创建邀请码失败") });
  }

  revalidatePath("/admin/invites");
  return back("/admin/invites", { ok: `邀请码 ${code} 已生成` });
}

export async function toggleInviteAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return back("/admin/invites", { error: "缺少邀请码 ID" });
  const record = await prisma.inviteCode.findUnique({ where: { id }, select: { active: true } });
  if (!record) return back("/admin/invites", { error: "邀请码不存在" });
  await prisma.inviteCode.update({ where: { id }, data: { active: !record.active } });
  revalidatePath("/admin/invites");
  return back("/admin/invites", { ok: record.active ? "邀请码已停用" : "邀请码已启用" });
}

export async function deleteInviteAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return back("/admin/invites", { error: "缺少邀请码 ID" });
  await prisma.inviteCode.delete({ where: { id } }).catch(() => null);
  revalidatePath("/admin/invites");
  return back("/admin/invites", { ok: "邀请码已删除" });
}
