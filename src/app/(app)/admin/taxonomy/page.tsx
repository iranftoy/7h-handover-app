import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  createCategoryAction,
  deleteCategoryAction,
  deleteTagAction,
  renameTagAction,
  updateCategoryAction,
} from "@/server/actions/taxonomy";
import { Card, Input } from "@/components/ui/surface";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Flash } from "@/components/ui/flash";

export const metadata: Metadata = { title: "分类管理" };

export default async function TaxonomyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : "";
  const error = typeof sp.error === "string" ? sp.error : "";

  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { documents: true } } },
    }),
    prisma.tag.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { documents: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-on-surface">分类</h1>
      </header>

      <Flash ok={ok} error={error} />

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-on-surface">分类</h2>

        <form
          action={createCategoryAction}
          className="mt-3 grid gap-2 rounded-xl bg-surface-container p-3 sm:grid-cols-2 lg:grid-cols-[1fr_0.7fr_0.4fr_auto]"
        >
          <Input name="name" required placeholder="名称" className="h-9 text-xs" />
          <Input name="slug" placeholder="slug（留空自动）" className="h-9 text-xs" />
          <Input name="sortOrder" type="number" defaultValue={0} min={0} max={999} placeholder="排序" className="h-9 text-xs" />
          <button type="submit" className="inline-flex h-9 items-center justify-center gap-1 rounded-full bg-primary px-3 text-xs text-on-primary">
            <Plus className="h-3.5 w-3.5" />
            添加
          </button>
        </form>

        <ul className="mt-3 space-y-2">
          {categories.map((category) => (
            <li key={category.id} className="rounded-xl border border-outline-variant/60 p-2.5">
              <form
                action={updateCategoryAction}
                className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_0.7fr_0.4fr_auto_auto]"
              >
                <input type="hidden" name="id" value={category.id} />
                <Input name="name" defaultValue={category.name} className="h-9 text-xs" aria-label="分类名称" />
                <Input name="slug" defaultValue={category.slug} className="h-9 text-xs" aria-label="slug" />
                <Input name="sortOrder" type="number" defaultValue={category.sortOrder} className="h-9 text-xs" aria-label="排序" />
                <label className="inline-flex items-center gap-1.5 text-[11px] text-on-surface-variant">
                  <input type="checkbox" name="active" defaultChecked={category.active} className="h-3.5 w-3.5 accent-[var(--primary)]" />
                  启用
                </label>
                <button type="submit" className="rounded-lg bg-primary/10 px-3 text-xs text-primary hover:bg-primary/20">
                  保存
                </button>
              </form>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-on-surface-variant">
                <span>
                  {category._count.documents} 篇文档 · {category.active ? "已启用" : "已停用"}
                </span>
                <form action={deleteCategoryAction}>
                  <input type="hidden" name="id" value={category.id} />
                  <ConfirmButton
                    message={`确定删除分类「${category.name}」吗？分类下有文档时会被拒绝。`}
                    className="text-error hover:underline"
                  >
                    删除
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-on-surface">标签</h2>
        <p className="mt-1 text-[11px] text-on-surface-variant">共 {tags.length} 个标签</p>

        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {tags.map((tag) => (
            <li key={tag.id} className="flex items-center gap-2 rounded-xl border border-outline-variant/60 px-2.5 py-2">
              <form action={renameTagAction} className="flex flex-1 items-center gap-2">
                <input type="hidden" name="id" value={tag.id} />
                <Input name="name" defaultValue={tag.name} className="h-8 text-xs" aria-label="标签名称" />
                <button type="submit" className="rounded-lg px-2 py-1 text-[11px] text-primary hover:bg-primary/10">
                  保存
                </button>
              </form>
              <span className="shrink-0 text-[10px] tabular-nums text-on-surface-variant">{tag._count.documents}</span>
              <form action={deleteTagAction}>
                <input type="hidden" name="id" value={tag.id} />
                <ConfirmButton message={`删除标签「${tag.name}」？文档会解除该标签。`} className="text-[10px] text-error hover:underline">
                  删除
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
