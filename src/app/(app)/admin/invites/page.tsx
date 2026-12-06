import type { Metadata } from "next";
import { Ticket } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { createInviteAction, deleteInviteAction, toggleInviteAction } from "@/server/actions/admin";
import { Card, EmptyState, Input, Select } from "@/components/ui/surface";
import { buttonClasses } from "@/components/ui/button";
import { CopyButton } from "@/components/admin/copy-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Flash } from "@/components/ui/flash";

export const metadata: Metadata = { title: "邀请码" };

export default async function InvitesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : "";
  const error = typeof sp.error === "string" ? sp.error : "";

  const invites = await prisma.inviteCode.findMany({
    include: { createdBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-on-surface">
          <Ticket className="h-5 w-5 text-primary" />
          邀请码
        </h1>
      </header>

      <Flash ok={ok} error={error} />

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-on-surface">生成邀请码</h2>
        <form action={createInviteAction} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <Select name="role" className="h-9 text-xs" aria-label="注册角色">
            <option value="MEMBER">普通社员</option>
            <option value="ADMIN">管理员</option>
          </Select>
          <Input name="maxUses" type="number" min={1} max={50} defaultValue={5} placeholder="可用次数" className="h-9 text-xs" aria-label="可用次数" />
          <Input name="expiresInDays" type="number" min={1} max={365} defaultValue={30} placeholder="有效天数" className="h-9 text-xs" aria-label="有效天数" />
          <Input name="note" placeholder="备注，如 2026 春季招新" className="h-9 text-xs" aria-label="备注" />
          <button type="submit" className={buttonClasses("filled", "sm")}>
            生成
          </button>
        </form>
      </Card>

      {invites.length ? (
        <ul className="divide-y divide-outline-variant/50 rounded-lg border border-outline-variant/70 bg-surface-container-low">
          {invites.map((invite) => {
            const expired = invite.expiresAt ? invite.expiresAt.getTime() < Date.now() : false;
            const exhausted = invite.usedCount >= invite.maxUses;
            const usable = invite.active && !expired && !exhausted;
            return (
              <li key={invite.id} className="p-3">
                <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                  <div className="min-w-0 flex-1 basis-52">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[13px] font-semibold tracking-wider text-on-surface">{invite.code}</span>
                      <CopyButton text={invite.code} />
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] ${
                          usable
                            ? "bg-success-container text-on-success-container"
                            : "bg-surface-container-high text-on-surface-variant"
                        }`}
                      >
                        {!invite.active ? "已停用" : expired ? "已过期" : exhausted ? "已用尽" : "可用"}
                      </span>
                    </div>
                    <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-on-surface-variant">
                      <span>{invite.role === "ADMIN" ? "管理员" : "社员"}</span>
                      <span>{invite.usedCount} / {invite.maxUses} 次</span>
                      <span>{invite.expiresAt ? formatDate(invite.expiresAt) : "永久"}</span>
                      {invite.note ? <span className="min-w-0 break-words">{invite.note}</span> : null}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={toggleInviteAction}>
                      <input type="hidden" name="id" value={invite.id} />
                      <button type="submit" className="text-[11px] text-primary hover:underline">
                        {invite.active ? "停用" : "启用"}
                      </button>
                    </form>
                    <form action={deleteInviteAction}>
                      <input type="hidden" name="id" value={invite.id} />
                      <ConfirmButton message={`确定删除邀请码 ${invite.code} 吗？`} className="text-[11px] text-error hover:underline">
                        删除
                      </ConfirmButton>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={<Ticket className="h-10 w-10" />} title="暂无邀请码" />
      )}
    </div>
  );
}
