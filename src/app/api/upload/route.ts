import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

const IMAGE_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

const FILE_MIME: Record<string, string> = {
  ...IMAGE_MIME,
  "application/pdf": "pdf",
  "application/zip": "zip",
  "text/plain": "txt",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
};

const IMAGE_LIMIT = 6 * 1024 * 1024;
const FILE_LIMIT = 20 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "没有收到文件" }, { status: 400 });
  }

  const mime = file.type || "application/octet-stream";
  const ext = FILE_MIME[mime];
  if (!ext) {
    return NextResponse.json({ error: `不支持的文件类型：${mime || "未知"}` }, { status: 415 });
  }

  const isImage = Boolean(IMAGE_MIME[mime]);
  const limit = isImage ? IMAGE_LIMIT : FILE_LIMIT;
  if (file.size > limit) {
    return NextResponse.json(
      { error: isImage ? "图片不能超过 6MB" : "附件不能超过 20MB" },
      { status: 413 }
    );
  }

  const dir = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");
  await mkdir(dir, { recursive: true });

  const storedName = `${randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, storedName), buffer);

  await prisma.upload.create({
    data: {
      storedName,
      originalName: file.name || storedName,
      mime,
      size: file.size,
      uploaderId: user.id,
    },
  });

  return NextResponse.json({
    url: `/api/files/${storedName}`,
    name: file.name || storedName,
    size: file.size,
    mime,
    image: isImage,
  });
}
