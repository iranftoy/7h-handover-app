import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FILE_REF = /\/api\/files\/([A-Za-z0-9-]+\.[A-Za-z0-9]+)/g;

function frontmatter(values: Record<string, string | string[] | undefined>): string {
  const lines = ["---"];
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === "") continue;
    if (Array.isArray(value)) {
      lines.push(`${key}: [${value.map((item) => JSON.stringify(item)).join(", ")}]`);
    } else {
      lines.push(`${key}: ${JSON.stringify(value)}`);
    }
  }
  lines.push("---", "");
  return lines.join("\n");
}

function safeSegment(value: string): string {
  return value.replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 60) || "untitled";
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "仅管理员可导出" }, { status: 403 });

  const documents = await prisma.document.findMany({
    include: {
      category: { select: { name: true, slug: true, sortOrder: true } },
      cohort: { select: { label: true } },
      author: { select: { name: true } },
      tags: { include: { tag: { select: { name: true } } } },
    },
    orderBy: [{ category: { sortOrder: "asc" } }, { publishedAt: "desc" }],
  });

  const zip = new JSZip();
  const docsFolder = zip.folder("docs");
  const assetsFolder = zip.folder("assets");

  const assetCandidates = new Set<string>();
  for (const doc of documents) {
    for (const match of doc.content.matchAll(FILE_REF)) {
      assetCandidates.add(match[1]);
    }
  }

  const availableAssets = new Set<string>();
  if (assetCandidates.size) {
    const uploads = await prisma.upload.findMany({
      where: { storedName: { in: [...assetCandidates] } },
      select: { storedName: true, originalName: true },
    });
    const byName = new Map(uploads.map((upload) => [upload.storedName, upload]));
    const dir = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");

    for (const name of assetCandidates) {
      const upload = byName.get(name);
      if (!upload) continue;
      try {
        const buffer = await readFile(path.join(dir, name));
        assetsFolder?.file(name, buffer);
        availableAssets.add(name);
      } catch {
        // 文件缺失时跳过，正文内链接保持原样。
      }
    }
  }

  const indexRows: string[] = [];
  for (const doc of documents) {
    const tags = doc.tags.map((item) => item.tag.name).sort((a, b) => a.localeCompare(b, "zh-CN"));
    let content = doc.content;
    for (const name of availableAssets) {
      content = content.split(`/api/files/${name}`).join(`../assets/${name}`);
    }

    const meta = frontmatter({
      title: doc.title,
      slug: doc.slug,
      summary: doc.summary,
      category: doc.category?.name,
      cohort: doc.cohort?.label,
      tags,
      author: doc.author.name,
      status: doc.status,
      published: doc.publishedAt ? formatDate(doc.publishedAt) : undefined,
      updated: formatDate(doc.updatedAt),
    });

    const filename = `${safeSegment(doc.category?.slug ?? "uncategorized")}__${safeSegment(doc.slug)}.md`;
    docsFolder?.file(filename, `${meta}${content}\n`);
    indexRows.push(`| [${doc.title}](docs/${filename}) | ${doc.category?.name ?? "未分类"} | ${doc.cohort?.label ?? "-"} | ${doc.author.name} | ${formatDate(doc.publishedAt ?? doc.updatedAt)} | ${doc.status} |`);
  }

  const readme = [
    "# 创客七户社 · 交接知识库归档",
    "",
    `- 导出时间：${formatDate(new Date())}`,
    `- 文档数量：${documents.length}`,
    `- 图片/附件：${availableAssets.size} 个（位于 assets/）`,
    `- 导出人：${user.name}`,
    "",
    "## 文档索引",
    "",
    "| 标题 | 分类 | 届别 | 作者 | 日期 | 状态 |",
    "| --- | --- | --- | --- | --- | --- |",
    ...(indexRows.length ? indexRows : ["| 暂无文档 | - | - | - | - | - |"]),
    "",
    "## 说明",
    "",
    "- 每篇文档为独立 Markdown 文件，头部 YAML 为元数据。",
    "- 文内图片与附件引用已改写为相对路径 `../assets/...`，将 docs/ 与 assets/ 保持同级即可离线阅读。",
    "- 归档不包含账号、邀请码、审核记录等内部数据；如需完整迁移，请打包宿主机 `data/` 目录。",
    "",
  ].join("\n");

  zip.file("README.md", readme);
  zip.file(
    "meta.json",
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        exportedBy: { name: user.name, username: user.username },
        documentCount: documents.length,
        documents: documents.map((doc) => ({
          title: doc.title,
          slug: doc.slug,
          category: doc.category?.name ?? null,
          cohort: doc.cohort?.label ?? null,
          tags: doc.tags.map((item) => item.tag.name),
          author: doc.author.name,
          status: doc.status,
          publishedAt: doc.publishedAt?.toISOString() ?? null,
        })),
      },
      null,
      2,
    ),
  );

  const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 6 } });
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Length": String(buffer.length),
      "Content-Disposition": `attachment; filename="7hmakers-handover-${date}.zip"; filename*=UTF-8''${encodeURIComponent(`创客七户社交接归档-${date}.zip`)}`,
      "Cache-Control": "no-store",
    },
  });
}
