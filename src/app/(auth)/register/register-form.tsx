"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";
import { registerAction } from "@/server/actions/auth";
import { Field, Input } from "@/components/ui/surface";
import { Button } from "@/components/ui/button";

export function RegisterForm({ initialCode }: { initialCode?: string }) {
  const [state, formAction, pending] = useActionState(registerAction, null);
  const errors = state?.fieldErrors ?? {};

  return (
    <div>
      <h1 className="mb-7 text-2xl font-semibold tracking-tight text-on-surface">注册</h1>

      <form action={formAction} className="space-y-4">
        <Field label="姓名" htmlFor="name" error={errors.name}>
          <Input id="name" name="name" autoComplete="name" placeholder="姓名" required />
        </Field>

        <Field label="账号" htmlFor="username" error={errors.username}>
          <Input id="username" name="username" autoComplete="username" placeholder="账号" required />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="密码" htmlFor="password" error={errors.password}>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="密码"
              required
            />
          </Field>
          <Field label="确认密码" htmlFor="confirm" error={errors.confirm}>
            <Input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              placeholder="确认密码"
              required
            />
          </Field>
        </div>

        <Field label="邀请码" htmlFor="code" error={errors.code}>
          <Input
            id="code"
            name="code"
            defaultValue={initialCode}
            placeholder="邀请码"
            autoCapitalize="characters"
            className="font-mono uppercase"
            required
          />
        </Field>

        {state?.error ? (
          <div className="flex items-start gap-2 rounded-xl bg-error-container/70 px-3.5 py-3 text-xs leading-5 text-on-error-container">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{state.error}</span>
          </div>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {pending ? "注册中" : "注册"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-on-surface-variant">
        已有账号？
        <Link href="/login" className="ml-1 font-medium text-primary hover:underline">
          登录
        </Link>
      </p>
    </div>
  );
}
