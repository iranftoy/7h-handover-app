import type { Metadata } from "next";
import { KeyRound, UserPlus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { updateMemberAction, createMemberAction, resetMemberPasswordAction } from "@/server/actions/admin";
import { buttonClasses } from "@/components/ui/button";
import { Card, Input, Select } from "@/components/ui/surface";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Flash } from "@/components/ui/flash";

export const metadata: Metadata = { title: "成员管理" };

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : "";
  const error = typeof sp.error === "string" ? sp.error : "";

  const [users, cohorts] = await Promise.all([
    prisma.user.findMany({
      include: {
        cohort: { select: { label: true } },
        _count: { select: { documents: true } },
      },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    }),
    prisma.cohort.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, label: true } }),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-on-surface">
          成员管理
          <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-xs font-normal tabular-nums text-on-surface-variant">
            {users.length}
          </span>
        </h1>
      </header>

      <Flash ok={ok} error={error} />

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-on-surface">
          <UserPlus className="h-4 w-4 text-primary" />
          新建成员
        </h2>
        <form action={createMemberAction} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <Input name="name" required placeholder="姓名" className="h-9 text-xs" />
          <Input name="username" required placeholder="账号" className="h-9 text-xs" />
          <Input name="password" type="password" required minLength={8} placeholder="密码" className="h-9 text-xs" />
          <Select name="role" className="h-9 text-xs" aria-label="角色">
            <option value="MEMBER">普通社员</option>
            <option value="ADMIN">管理员</option>
          </Select>
          <Select name="cohortId" className="h-9 text-xs" aria-label="届别">
            <option value="">未指定届别</option>
            {cohorts.map((cohort) => (
              <option key={cohort.id} value={cohort.id}>
                {cohort.label}
              </option>
            ))}
          </Select>
          <button type="submit" className={buttonClasses("filled", "sm")}>
            创建
          </button>
        </form>
      </Card>

      <div className="space-y-2">
        {users.map((user) => {
          const isSelf = user.id === admin.id;
          return (
            <Card key={user.id} className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-container text-sm font-semibold text-on-primary-container">
                  {user.name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-on-surface">{user.name}</span>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                      {user.role === "ADMIN" ? "管理员" : "社员"}
                    </span>
                    {!user.active ? (
                      <span className="rounded-full bg-error-container px-2 py-0.5 text-[10px] text-on-error-container">
                        已停用
                      </span>
                    ) : null}
                    {isSelf ? <span className="text-[10px] text-on-surface-variant">当前账号</span> : null}
                  </div>
                  <p className="truncate text-[11px] text-on-surface-variant">
                    @{user.username} · {user.cohort?.label ?? "未指定届别"} · {user._count.documents} 篇 ·{" "}
                    {formatDate(user.createdAt)}
                  </p>
                </div>
              </div>

              {!isSelf ? (
                <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-outline-variant/50 pt-3">
                  <form action={updateMemberAction} className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="id" value={user.id} />
                    <label className="text-[10px] text-on-surface-variant">
                      <span className="mb-1 block">角色</span>
                      <Select name="role" defaultValue={user.role} className="h-8 w-auto text-xs">
                        <option value="MEMBER">社员</option>
                        <option value="ADMIN">管理员</option>
                      </Select>
                    </label>
                    <label className="text-[10px] text-on-surface-variant">
                      <span className="mb-1 block">届别</span>
                      <Select name="cohortId" defaultValue={user.cohortId ?? ""} className="h-8 w-auto text-xs">
                        <option value="">未指定</option>
                        {cohorts.map((cohort) => (
                          <option key={cohort.id} value={cohort.id}>
                            {cohort.label}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <label className="inline-flex h-8 items-center gap-1.5 text-[11px] text-on-surface-variant">
                      <input
                        type="checkbox"
                        name="active"
                        defaultChecked={user.active}
                        className="h-3.5 w-3.5 accent-[var(--primary)]"
                      />
                      启用
                    </label>
                    <ConfirmButton
                      message={`保存对「${user.name}」的修改？`}
                      className="h-8 rounded-full bg-primary/10 px-3 text-xs text-primary hover:bg-primary/20"
                    >
                      保存
                    </ConfirmButton>
                  </form>

                  <form action={resetMemberPasswordAction} className="ml-auto flex items-end gap-2">
                    <input type="hidden" name="id" value={user.id} />
                    <label className="text-[10px] text-on-surface-variant">
                      <span className="mb-1 flex items-center gap-1">
                        <KeyRound className="h-3 w-3" />
                        重置密码
                      </span>
                      <Input name="password" type="password" minLength={8} placeholder="新密码" className="h-8 w-44 text-xs" />
                    </label>
                    <ConfirmButton
                      message={`确定重置「${user.name}」的密码吗？`}
                      className="h-8 rounded-full border border-outline-variant px-3 text-xs text-on-surface hover:bg-on-surface/5"
                    >
                      重置
                    </ConfirmButton>
                  </form>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
