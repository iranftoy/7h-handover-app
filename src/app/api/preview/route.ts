import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { renderMarkdown } from "@/lib/markdown";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { content?: unknown } | null;
  const content = typeof body?.content === "string" ? body.content : "";
  if (content.length > 300_000) {
    return NextResponse.json({ error: "内容过长" }, { status: 413 });
  }

  try {
    const canViewSecrets = user.role === "ADMIN";
    const secretRecords = canViewSecrets ? await prisma.secret.findMany() : [];
    const secrets = Object.fromEntries(secretRecords.map((secret) => [secret.key, secret.value]));
    const { html, headings } = await renderMarkdown(content, { secrets, canViewSecrets });
    return NextResponse.json({ html, headings });
  } catch (error) {
    console.error("preview failed", error);
    return NextResponse.json({ error: "预览渲染失败" }, { status: 500 });
  }
}
