import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Cohort, Document, User } from "@prisma/client";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export type CurrentUser = User & { cohort: Cohort | null };

/**
 * 每次请求内只查一次数据库。
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await verifySession(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: { cohort: true },
  });

  if (!user || !user.active) return null;
  return user;
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/?denied=1");
  return user;
}

export function isAdmin(user: Pick<User, "role"> | null | undefined) {
  return user?.role === "ADMIN";
}

export function canEditDocument(
  user: Pick<User, "id" | "role">,
  doc: Pick<Document, "authorId" | "status">
) {
  if (user.role === "ADMIN") return true;
  // 已发布文档允许任何成员提交修改稿
  if (doc.status === "PUBLISHED") return true;
  if (doc.authorId !== user.id) return false;
  return doc.status !== "ARCHIVED";
}

export function canViewDocument(
  user: Pick<User, "id" | "role">,
  doc: Pick<Document, "authorId" | "status">
) {
  if (doc.status === "PUBLISHED") return true;
  if (user.role === "ADMIN") return true;
  return doc.authorId === user.id;
}
