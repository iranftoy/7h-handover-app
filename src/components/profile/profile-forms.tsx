"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, Save, ShieldCheck } from "lucide-react";
import { changePasswordAction, updateProfileAction } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/surface";

export function ProfileForm({
  name,
  cohortId,
  cohorts,
}: {
  name: string;
  cohortId: string;
  cohorts: { id: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(updateProfileAction, null);

  return (
    <form action={formAction} className="space-y-3">
      <Field label="昵称" error={state?.fieldErrors?.name}>
        <Input name="name" defaultValue={name} placeholder="你的昵称" />
      </Field>
      <Field label="所属届别">
        <Select name="cohortId" defaultValue={cohortId}>
          <option value="">未指定</option>
          {cohorts.map((cohort) => (
            <option key={cohort.id} value={cohort.id}>
              {cohort.label}
            </option>
          ))}
        </Select>
      </Field>
      <Button type="submit" variant="tonal" size="sm" disabled={pending}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
        保存资料
      </Button>
      {state?.error ? <p className="text-xs text-error">{state.error}</p> : null}
      {state?.ok ? (
        <p className="flex items-center gap-1 text-xs text-success">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, null);

  return (
    <form action={formAction} className="space-y-3">
      <Field label="当前密码" error={state?.fieldErrors?.current}>
        <Input name="current" type="password" autoComplete="current-password" placeholder="输入当前密码" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="新密码" error={state?.fieldErrors?.password}>
          <Input name="password" type="password" autoComplete="new-password" placeholder="新密码" />
        </Field>
        <Field label="确认新密码" error={state?.fieldErrors?.confirm}>
          <Input name="confirm" type="password" autoComplete="new-password" placeholder="再输入一次" />
        </Field>
      </div>
      <Button type="submit" variant="outlined" size="sm" disabled={pending}>
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
        更新密码
      </Button>
      {state?.error ? <p className="text-xs text-error">{state.error}</p> : null}
      {state?.ok ? (
        <p className="flex items-center gap-1 text-xs text-success">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
