import type { Metadata } from "next";
import Link from "next/link";
import { LayoutTemplate, Pencil, Plus, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteTemplateAction } from "@/server/actions/templates";
import { buttonClasses } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/surface";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Flash } from "@/components/ui/flash";

export const metadata: Metadata = { title: "模板" };

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : "";
  const error = typeof sp.error === "string" ? sp.error : "";

  const templates = await prisma.template.findMany({
    include: { category: { select: { name: true } } },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-on-surface">模板</h1>
        <Link href="/admin/templates/new" className={buttonClasses("filled")}>
          <Plus className="h-4 w-4" />
          新建模板
        </Link>
      </header>

      <Flash ok={ok} error={error} />

      {templates.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <Card key={template.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <LayoutTemplate className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] text-on-surface-variant">
                  排序 {template.sortOrder}
                </span>
              </div>
              <h2 className="mt-2.5 text-sm font-semibold text-on-surface">{template.name}</h2>
              <p className="mt-2 text-[10px] text-on-surface-variant">
                {template.category?.name ?? "不关联分类"} · {template.content.length} 字符
              </p>
              <div className="mt-3 flex items-center gap-2 border-t border-outline-variant/50 pt-2.5">
                <Link
                  href={`/admin/templates/${template.id}`}
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  <Pencil className="h-3 w-3" />
                  编辑
                </Link>
                <form action={deleteTemplateAction} className="ml-auto">
                  <input type="hidden" name="id" value={template.id} />
                  <ConfirmButton
                    message={`确定删除模板「${template.name}」吗？`}
                    className="inline-flex items-center gap-1 text-[11px] text-error hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    删除
                  </ConfirmButton>
                </form>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={<LayoutTemplate className="h-10 w-10" />} title="暂无模板" />
      )}
    </div>
  );
}
