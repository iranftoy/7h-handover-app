import type { Metadata } from "next";
import { KeyRound, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  createSecretAction,
  deleteSecretAction,
  updateSecretAction,
} from "@/server/actions/secrets";
import { Card, Input, Textarea } from "@/components/ui/surface";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Flash } from "@/components/ui/flash";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Secrets" };

export default async function SecretsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : "";
  const error = typeof sp.error === "string" ? sp.error : "";

  const secrets = await prisma.secret.findMany({ orderBy: { key: "asc" } });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-on-surface">
          <KeyRound className="h-5 w-5 text-primary" />
          Secrets
          <span className="rounded-lg bg-surface-container px-2 py-0.5 text-xs font-medium text-on-surface-variant">
            {secrets.length}
          </span>
        </h1>
      </header>

      <Flash ok={ok} error={error} />

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-on-surface">新建 Secret</h2>
        <form
          action={createSecretAction}
          className="mt-3 grid gap-2 rounded-lg bg-surface-container p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
        >
          <Input name="key" required placeholder="标识，如 github-token" className="h-9 text-xs" />
          <Input name="label" placeholder="备注（可选）" className="h-9 text-xs" />
          <Textarea
            name="value"
            required
            placeholder="值"
            rows={3}
            spellCheck={false}
            autoComplete="off"
            className="font-mono text-xs sm:col-span-2"
          />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-primary px-3 text-xs text-on-primary sm:col-span-2 sm:w-fit"
          >
            <Plus className="h-3.5 w-3.5" />
            创建
          </button>
        </form>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-on-surface">已有 Secret</h2>
          <p className="text-xs text-on-surface-variant">
            正文中写{" "}
            <code className="rounded-md bg-surface-container-high px-1.5 py-0.5 font-mono text-on-surface">
              {"{{secret:key}}"}
            </code>{" "}
            引用；管理员可见值，普通成员显示仅管理员可见。
          </p>
        </div>

        {secrets.length === 0 ? (
          <p className="mt-6 text-xs text-on-surface-variant">还没有 Secret。</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {secrets.map((secret) => (
              <li key={secret.id} className="rounded-lg border border-outline-variant/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-on-surface">{secret.key}</span>
                    {secret.label ? (
                      <span className="text-xs text-on-surface-variant">{secret.label}</span>
                    ) : null}
                  </div>
                  <span className="text-[11px] text-on-surface-variant">
                    {secret.updatedBy ? `${secret.updatedBy} · ` : ""}
                    {formatDateTime(secret.updatedAt)}
                  </span>
                </div>

                <form action={updateSecretAction} className="mt-3 grid gap-2">
                  <input type="hidden" name="id" value={secret.id} />
                  <Input name="label" defaultValue={secret.label} placeholder="备注" className="h-9 text-xs" />
                  <Textarea
                    name="value"
                    required
                    defaultValue={secret.value}
                    rows={2}
                    spellCheck={false}
                    autoComplete="off"
                    className="font-mono text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-9 w-fit items-center rounded-lg bg-primary px-3 text-xs text-on-primary"
                  >
                    保存
                  </button>
                </form>

                <form action={deleteSecretAction} className="mt-2 flex justify-end">
                  <input type="hidden" name="id" value={secret.id} />
                  <ConfirmButton
                    message={`确定删除 ${secret.key}？引用它的文档将显示“未配置”。`}
                    className="inline-flex h-8 items-center rounded-lg px-2 text-xs text-error hover:bg-error-container/50"
                  >
                    删除
                  </ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
