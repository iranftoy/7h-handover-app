import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

const NAME_PATTERN = /^[a-zA-Z0-9-]+\.(png|jpe?g|gif|webp|pdf|zip|txt|docx|pptx|xlsx)$/;

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const { name } = await params;
  if (!NAME_PATTERN.test(name)) {
    return NextResponse.json({ error: "非法文件名" }, { status: 400 });
  }

  const upload = await prisma.upload.findUnique({ where: { storedName: name } });
  if (!upload) return NextResponse.json({ error: "文件不存在" }, { status: 404 });

  const dir = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");
  try {
    const buffer = await readFile(path.join(dir, name));
    const isInline = upload.mime.startsWith("image/") || upload.mime === "application/pdf";
    const filename = encodeURIComponent(upload.originalName);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": upload.mime,
        "Content-Length": String(buffer.length),
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `${isInline ? "inline" : "attachment"}; filename*=UTF-8''${filename}`,
      },
    });
  } catch {
    return NextResponse.json({ error: "文件已被移动或删除" }, { status: 404 });
  }
}
