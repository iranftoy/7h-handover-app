import type { Metadata } from "next";
import Link from "next/link";
import { LogOut, ShieldCheck, UserRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DOC_STATUS, ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { logoutAction } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/surface";
import { StatusBadge } from "@/components/ui/badge";
import { PasswordForm, ProfileForm } from "@/components/profile/profile-forms";

export const metadata: Metadata = { title: "个人中心" };

export default async function MePage() {
  const user = await requireUser();

  const [docs, cohorts] = await Promise.all([
    prisma.document.findMany({
      where: { authorId: user.id },
      include: { category: { select: { name: true } }, cohort: { select: { label: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.cohort.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, label: true } }),
  ]);

  const counts = {
    total: docs.length,
    published: docs.filter((doc) => doc.status === DOC_STATUS.PUBLISHED).length,
    pending: docs.filter((doc) => doc.status === DOC_STATUS.PENDING).length,
    draft: docs.filter((doc) => doc.status === DOC_STATUS.DRAFT).length,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-on-surface">个人中心</h1>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-container text-xl font-semibold text-on-primary-container">
              {user.name.slice(0, 1)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-semibold text-on-surface">{user.name}</h2>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] text-primary">
                  {ROLE_LABELS[user.role] ?? user.role}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-on-surface-variant">@{user.username}</p>
              <p className="mt-2 text-[11px] text-on-surface-variant">
                {user.cohort?.label ?? "未指定届别"} · {formatDate(user.createdAt)}
              </p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-4 gap-2 text-center">
            {[
              { label: "全部", value: counts.total },
              { label: "已发布", value: counts.published },
              { label: "待审核", value: counts.pending },
              { label: "草稿", value: counts.draft },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-surface-container px-2 py-2">
                <dt className="text-[10px] text-on-surface-variant">{item.label}</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-on-surface">{item.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {user.role === "ADMIN" ? (
              <Link
                href="/admin/review"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-outline-variant px-4 text-xs font-medium text-on-surface hover:bg-on-surface/5"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                管理后台
              </Link>
            ) : null}
            <form action={logoutAction}>
              <Button type="submit" variant="text" size="sm" className="text-on-surface-variant">
                <LogOut className="h-3.5 w-3.5" />
                退出登录
              </Button>
            </form>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-on-surface">
            <UserRound className="h-4 w-4 text-primary" />
            编辑资料
          </h2>
          <div className="mt-3">
            <ProfileForm name={user.name} cohortId={user.cohortId ?? ""} cohorts={cohorts} />
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-on-surface">我的文档</h2>
        {docs.length ? (
          <ul className="mt-3 divide-y divide-outline-variant/50">
            {docs.map((doc) => (
              <li key={doc.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/docs/${doc.slug}`}
                    className="block truncate text-sm font-medium text-on-surface hover:text-primary"
                  >
                    {doc.title}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-on-surface-variant">
                    {doc.category?.name ?? "未分类"} · {doc.cohort?.label ?? "未指定"} ·{" "}
                    {formatDate(doc.updatedAt)}
                  </p>
                </div>
                <StatusBadge status={doc.status} />
                <Link href={`/docs/${doc.slug}/edit`} className="text-xs text-primary hover:underline">
                  编辑
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="还没有文档" />
        )}
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-on-surface">修改密码</h2>
        <div className="mt-3 max-w-xl">
          <PasswordForm />
        </div>
      </Card>
    </div>
  );
}
