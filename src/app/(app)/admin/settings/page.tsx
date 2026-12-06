import type { Metadata } from "next";
import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/surface";

export const metadata: Metadata = { title: "数据" };

export default async function AdminSettingsPage() {
  await requireAdmin();

  const [users, documents, published, uploads] = await Promise.all([
    prisma.user.count(),
    prisma.document.count(),
    prisma.document.count({ where: { status: "PUBLISHED" } }),
    prisma.upload.count(),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-on-surface">数据</h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "成员", value: users },
          { label: "文档", value: documents },
          { label: "已发布", value: published },
          { label: "附件", value: uploads },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-2xl font-semibold tabular-nums text-on-surface">{item.value}</p>
            <p className="text-xs text-on-surface-variant">{item.label}</p>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-on-surface">
          <Download className="h-4 w-4 text-primary" />
          导出
        </h2>
        <form action="/api/export" method="GET" className="mt-3">
          <button type="submit" className={buttonClasses("outlined", "sm")}>
            <Download className="h-4 w-4" />
            下载 Markdown 归档
          </button>
        </form>
      </Card>
    </div>
  );
}
