"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Eye, Loader2, Save } from "lucide-react";
import { createTemplateAction, updateTemplateAction } from "@/server/actions/templates";
import { Button } from "@/components/ui/button";
import { Card, Field, Input, Select, Textarea } from "@/components/ui/surface";

export function TemplateEditor({
  template,
  categories,
}: {
  template?: {
    id: string;
    name: string;
    content: string;
    categoryId: string;
    sortOrder: number;
  };
  categories: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(
    template ? updateTemplateAction : createTemplateAction,
    null
  );
  const [content, setContent] = useState(template?.content ?? "");
  const [previewHtml, setPreviewHtml] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (!showPreview) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/preview", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ content }),
          signal: controller.signal,
        });
        if (response.ok) {
          const data = (await response.json()) as { html: string };
          setPreviewHtml(data.html);
        }
      } catch {
        // ignore
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [content, showPreview]);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link href="/admin/templates" className="inline-flex items-center gap-1 text-xs text-on-surface-variant hover:text-primary">
          <ArrowLeft className="h-3.5 w-3.5" />
          返回模板列表
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-on-surface">
          {template ? "编辑模板" : "新建模板"}
        </h1>
      </div>

      {state?.error ? (
        <div className="flex items-start gap-2 rounded-xl bg-error-container px-4 py-3 text-xs text-on-error-container">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
        {template ? <input type="hidden" name="id" value={template.id} /> : null}

        <Card className="space-y-3 p-5">
          <Field label="模板名称" error={state?.fieldErrors?.name}>
            <Input name="name" defaultValue={template?.name} required placeholder="模板名称" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="关联分类">
              <Select name="categoryId" defaultValue={template?.categoryId ?? ""}>
                <option value="">不关联</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="排序">
              <Input name="sortOrder" type="number" defaultValue={template?.sortOrder ?? 0} min={0} max={999} />
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-on-surface">模板正文（Markdown）</h2>
            <Button type="button" variant="text" size="sm" onClick={() => setShowPreview((value) => !value)}>
              <Eye className="h-3.5 w-3.5" />
              {showPreview ? "收起预览" : "预览"}
            </Button>
          </div>
          <div className={showPreview ? "mt-3 grid gap-3 lg:grid-cols-2" : "mt-3"}>
            <Field label="正文内容" error={state?.fieldErrors?.content}>
              <Textarea
                name="content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={18}
                placeholder="## 项目背景&#10;&#10;在此填写…"
                className="min-h-[320px] font-mono text-xs leading-6"
              />
            </Field>
            {showPreview ? (
              <div className="rounded-lg border border-outline-variant/60 bg-surface-container-lowest px-4 py-3">
                <div className="markdown" dangerouslySetInnerHTML={{ __html: previewHtml }} />
              </div>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] text-on-surface-variant">{content.length} 字符</p>
        </Card>

        <div className="flex justify-end gap-2">
          <Link href="/admin/templates" className="inline-flex h-10 items-center rounded-full border border-outline-variant px-4 text-sm text-on-surface">
            取消
          </Link>
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            保存模板
          </Button>
        </div>
      </form>
    </div>
  );
}
