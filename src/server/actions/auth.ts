"use server";

import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { compare, hash } from "bcryptjs";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from "@/lib/session";
import { requireUser } from "@/lib/auth";
import { changePasswordSchema, fieldErrors, loginSchema, profileSchema, registerSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function isRateLimited(key: string) {
  const record = attempts.get(key);
  if (!record) return false;
  if (Date.now() > record.resetAt) {
    attempts.delete(key);
    return false;
  }
  return record.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string) {
  const record = attempts.get(key);
  if (!record || Date.now() > record.resetAt) {
    attempts.set(key, { count: 1, resetAt: Date.now() + WINDOW_MS });
    return;
  }
  record.count += 1;
}

async function setSessionCookie(token: string) {
  const requestHeaders = await headers();
  const forwardedProto = requestHeaders.get("x-forwarded-proto");
  const secure = process.env.COOKIE_SECURE === "true" || forwardedProto === "https";

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

function safeNext(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const { username, password } = parsed.data;
  if (isRateLimited(username)) {
    return { error: "尝试次数过多，请 5 分钟后再试。" };
  }

  const user = await prisma.user.findUnique({ where: { username } });
  const valid = user ? await compare(password, user.passwordHash).catch(() => false) : false;

  if (!user || !valid || !user.active) {
    recordFailure(username);
    return { error: "账号或密码不正确，或账号已被停用。" };
  }

  attempts.delete(username);
  const token = await signSession({
    sub: user.id,
    name: user.name,
    role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
  });
  await setSessionCookie(token);
  redirect(safeNext(formData.get("next")) || "/");
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    username: formData.get("username"),
    name: formData.get("name"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
    code: formData.get("code"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const { username, name, password, code } = parsed.data;
  const invite = await prisma.inviteCode.findUnique({
    where: { code: code.trim().toUpperCase() },
  });

  if (!invite || !invite.active) {
    return { fieldErrors: { code: "邀请码无效或已停用" } };
  }
  if (invite.expiresAt && invite.expiresAt.getTime() < Date.now()) {
    return { fieldErrors: { code: "邀请码已过期，请联系管理员" } };
  }
  if (invite.usedCount >= invite.maxUses) {
    return { fieldErrors: { code: "邀请码使用次数已用尽" } };
  }

  const existing = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (existing) {
    return { fieldErrors: { username: "该账号已被注册，请更换或直接登录" } };
  }

  const passwordHash = await hash(password, 10);

  try {
    const user = await prisma.$transaction(async (tx) => {
      const consumed = await tx.inviteCode.updateMany({
        where: { id: invite.id, active: true, usedCount: { lt: invite.maxUses } },
        data: { usedCount: { increment: 1 } },
      });
      if (consumed.count === 0) {
        throw new Error("INVITE_EXHAUSTED");
      }
      return tx.user.create({
        data: {
          username,
          name,
          passwordHash,
          role: invite.role === "ADMIN" ? "ADMIN" : "MEMBER",
        },
      });
    });

    const token = await signSession({
      sub: user.id,
      name: user.name,
      role: user.role === "ADMIN" ? "ADMIN" : "MEMBER",
    });
    await setSessionCookie(token);
  } catch (error) {
    if (error instanceof Error && error.message === "INVITE_EXHAUSTED") {
      return { fieldErrors: { code: "邀请码使用次数已用尽" } };
    }
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return { fieldErrors: { username: "该账号已被注册" } };
    }
    console.error("register failed", error);
    return { error: "注册失败，请稍后重试。" };
  }

  redirect("/");
}

export async function logoutAction() {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  redirect("/login");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse({
    current: formData.get("current"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const record = await prisma.user.findUnique({ where: { id: user.id } });
  if (!record) return { error: "账号不存在，请重新登录。" };

  const valid = await compare(parsed.data.current, record.passwordHash).catch(() => false);
  if (!valid) {
    return { fieldErrors: { current: "当前密码不正确" } };
  }

  const passwordHash = await hash(parsed.data.password, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  revalidatePath("/me");
  return { ok: true, message: "密码已更新。" };
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    cohortId: formData.get("cohortId"),
  });

  if (!parsed.success) {
    return { fieldErrors: fieldErrors(parsed.error) };
  }

  const cohortId = parsed.data.cohortId || null;
  if (cohortId) {
    const cohort = await prisma.cohort.findUnique({ where: { id: cohortId }, select: { id: true } });
    if (!cohort) return { fieldErrors: { cohortId: "所选届别不存在" } };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, cohortId },
  });
  revalidatePath("/");
  revalidatePath("/me");
  return { ok: true, message: "个人资料已更新。" };
}
