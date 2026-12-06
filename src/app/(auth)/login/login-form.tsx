"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, LockKeyhole, UserRound } from "lucide-react";
import { loginAction } from "@/server/actions/auth";
import { Field, Input } from "@/components/ui/surface";
import { Button } from "@/components/ui/button";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, null);

  return (
    <div>
      <h1 className="mb-8 text-2xl font-semibold tracking-tight text-on-surface">登录</h1>

      <form action={formAction} className="space-y-5">
        {next ? <input type="hidden" name="next" value={next} /> : null}

        <Field label="账号" htmlFor="username" error={state?.fieldErrors?.username}>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <Input
              id="username"
              name="username"
              autoComplete="username"
              placeholder="账号"
              className="pl-10"
              required
            />
          </div>
        </Field>

        <Field label="密码" htmlFor="password" error={state?.fieldErrors?.password}>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="密码"
              className="pl-10"
              required
            />
          </div>
        </Field>

        {state?.error ? (
          <div className="flex items-start gap-2 rounded-xl bg-error-container/70 px-3.5 py-3 text-xs leading-5 text-on-error-container">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{state.error}</span>
          </div>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {pending ? "登录中" : "登录"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-on-surface-variant">
        没有账号？
        <Link href="/register" className="ml-1 font-medium text-primary hover:underline">
          使用邀请码注册
        </Link>
      </p>
    </div>
  );
}
