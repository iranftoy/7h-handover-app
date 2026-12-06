"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Bold,
  Code2,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  KeyRound,
  LayoutTemplate,
  Link2,
  List,
  Loader2,
  Paperclip,
  PenLine,
  Quote,
  Rocket,
  Save,
  Send,
  type LucideIcon,
} from "lucide-react";
import { DOC_STATUS, DOC_STATUS_LABELS } from "@/lib/constants";
import { createDocumentAction, updateDocumentAction } from "@/server/actions/documents";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Card, Field, Input, Select, Textarea } from "@/components/ui/surface";

export type EditorCategory = { id: string; name: string };
export type EditorTemplate = { id: string; name: string; content: string };

export type EditorInitial = {
  id: string;
  title: string;
  summary: string;
  content: string;
  categoryId: string;
  tags: string;
  status: string;
  pending?: boolean;
  pendingRejected?: boolean;
};

export function DocumentEditor({
  mode,
  initial,
  categories,
  templates,
  isAdmin,
  backHref,
}: {
  mode: "create" | "edit";
  initial: EditorInitial;
  categories: EditorCategory[];
  templates: EditorTemplate[];
  isAdmin: boolean;
  backHref: string;
}) {
  const [state, formAction, pending] = useActionState(
    mode === "create" ? createDocumentAction : updateDocumentAction,
    null
  );

  const [content, setContent] = useState(initial.content);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewLoading, setPreviewLoading] = useState(true);
  const [mobileTab, setMobileTab] = useState<"write" | "preview">("write");
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [dirty, setDirty] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  const published = initial.status === DOC_STATUS.PUBLISHED;
  const needsReview = Boolean(initial.pending) || (!isAdmin && published);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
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
        // 下一轮输入会重试
      } finally {
        if (!controller.signal.aborted) setPreviewLoading(false);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [content]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function insertSnippet(before: string, after = "", placeholder = "") {
    const textarea = textareaRef.current;
    if (!textarea) {
      setContent((value) => `${value}${before}${placeholder}${after}`);
      return;
    }
    const start = textarea.selectionStart ?? content.length;
    const end = textarea.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;
    const next = `${content.slice(0, start)}${before}${selected}${after}${content.slice(end)}`;
    setContent(next);
    setDirty(true);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function appendLine(text: string) {
    const prefix = content.endsWith("\n") || content.length === 0 ? "" : "\n";
    setContent(`${content}${prefix}${text}`);
    setDirty(true);
  }

  async function uploadFile(file: File) {
    setUploading((count) => count + 1);
    setUploadError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const data = (await response.json().catch(() => ({}))) as {
        url?: string;
        name?: string;
        image?: boolean;
        error?: string;
      };
      if (!response.ok || !data.url) throw new Error(data.error || "上传失败");
      const snippet = data.image
        ? `![${data.name ?? "图片"}](${data.url})`
        : `[📎 ${data.name ?? "附件"}](${data.url})`;
      if (snippet.startsWith("!")) {
        insertSnippet(`\n${snippet}\n`);
      } else {
        appendLine(`- ${snippet}`);
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "上传失败");
    } finally {
      setUploading((count) => count - 1);
    }
  }

  function applyTemplate() {
    const template = templates.find((item) => item.id === templateId);
    if (!template) return;
    if (content.trim() && !window.confirm("套用模板会覆盖当前正文，确定继续吗？")) return;
    setContent(template.content);
    setDirty(true);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  }

  const charCount = content.length;
  const busy = pending || uploading > 0;

  return (
    <form action={formAction} onInput={() => setDirty(true)} className="mx-auto max-w-[1440px]">
      {mode === "edit" ? <input type="hidden" name="id" value={initial.id} /> : null}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1 text-xs text-on-surface-variant transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-on-surface">
              {mode === "create" ? "新建文档" : "编辑文档"}
            </h1>
            {mode === "edit" ? (
              <span className="rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] text-on-surface-variant">
                {initial.pending
                  ? initial.pendingRejected
                    ? "修改稿被退回"
                    : "修改稿待审核"
                  : DOC_STATUS_LABELS[initial.status] ?? initial.status}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!needsReview ? (
            <button
              type="submit"
              name="intent"
              value="save"
              disabled={busy}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-outline-variant px-4 text-sm font-medium text-on-surface transition-colors hover:bg-on-surface/5 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {published ? "保存" : "保存草稿"}
            </button>
          ) : null}
          {isAdmin && published ? null : (
            <button
              type="submit"
              name="intent"
              value="submit"
              disabled={busy}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {needsReview ? (initial.pending ? "更新修改稿" : "提交修改") : "提交审核"}
            </button>
          )}
          {isAdmin ? (
            <button
              type="submit"
              name="intent"
              value="publish"
              disabled={busy}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-tertiary text-sm font-medium text-on-tertiary transition-colors hover:bg-tertiary/90 disabled:opacity-50"
            >
              <Rocket className="h-4 w-4" />
              发布
            </button>
          ) : null}
        </div>
      </div>

      {state?.error ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-error-container px-4 py-3 text-xs text-on-error-container">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <div>
            <Input
              name="title"
              defaultValue={initial.title}
              placeholder="文档标题"
              aria-label="标题"
              className={cn("h-14 rounded-2xl text-lg font-semibold", state?.fieldErrors?.title && "border-error")}
            />
            {state?.fieldErrors?.title ? (
              <p className="mt-1 text-xs text-error">{state.fieldErrors.title}</p>
            ) : null}
          </div>

          <div
            className={cn(
              "overflow-hidden rounded-2xl border bg-surface-container-lowest transition-colors",
              dragActive ? "border-primary ring-2 ring-primary/20" : "border-outline-variant/80"
            )}
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            <div className="flex flex-wrap items-center gap-0.5 border-b border-outline-variant/70 bg-surface-container-low px-2 py-1.5">
              <ToolButton icon={Bold} label="加粗" onClick={() => insertSnippet("**", "**", "加粗文字")} />
              <ToolButton icon={Italic} label="斜体" onClick={() => insertSnippet("*", "*", "斜体文字")} />
              <ToolButton icon={Heading2} label="二级标题" onClick={() => appendLine("\n## 标题\n")} />
              <span className="mx-1 h-5 w-px bg-outline-variant/70" />
              <ToolButton icon={List} label="无序列表" onClick={() => appendLine("- 列表项")} />
              <ToolButton icon={Quote} label="引用" onClick={() => appendLine("> 引用内容")} />
              <ToolButton
                icon={Link2}
                label="插入链接"
                onClick={() => {
                  const url = window.prompt("链接地址", "https://");
                  if (url) insertSnippet(`[链接文字](${url})`);
                }}
              />
              <ToolButton
                icon={Code2}
                label="代码块"
                onClick={() => insertSnippet("\n```\n", "\n```\n", "// code")}
              />
              <span className="mx-1 h-5 w-px bg-outline-variant/70" />
              <ToolButton icon={ImagePlus} label="上传图片" onClick={() => fileInputRef.current?.click()} />
              <ToolButton icon={Paperclip} label="上传附件" onClick={() => attachmentInputRef.current?.click()} />
              {isAdmin ? (
                <ToolButton
                  icon={KeyRound}
                  label="引用 Secret"
                  onClick={() => {
                    const key = window.prompt("Secret 标识（在后台 Secrets 中创建）");
                    if (key?.trim()) {
                      insertSnippet(`{{secret:${key.trim().toLowerCase()}}}`);
                    }
                  }}
                />
              ) : null}
              {uploading > 0 ? (
                <span className="ml-1 inline-flex items-center gap-1 text-[11px] text-primary">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  上传中
                </span>
              ) : null}
              <div className="ml-auto flex items-center gap-1 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileTab("write")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px]",
                    mobileTab === "write" ? "bg-primary text-on-primary" : "text-on-surface-variant"
                  )}
                >
                  <PenLine className="h-3.5 w-3.5" />
                  编辑
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab("preview")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px]",
                    mobileTab === "preview" ? "bg-primary text-on-primary" : "text-on-surface-variant"
                  )}
                >
                  <Eye className="h-3.5 w-3.5" />
                  预览
                </button>
              </div>
            </div>

            <div className="grid lg:grid-cols-2">
              <div className={cn(mobileTab === "preview" && "hidden", "lg:block")}>
                <textarea
                  ref={textareaRef}
                  name="content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="在此输入正文"
                  spellCheck={false}
                  className="h-[58vh] min-h-[360px] w-full resize-none bg-transparent px-4 py-4 font-mono text-[13px] leading-7 text-on-surface outline-none placeholder:text-on-surface-variant/50"
                  onPaste={(event) => {
                    const file = Array.from(event.clipboardData.files).find((item) =>
                      item.type.startsWith("image/")
                    );
                    if (file) {
                      event.preventDefault();
                      void uploadFile(file);
                    }
                  }}
                />
              </div>

              <div
                className={cn(
                  "relative border-t border-outline-variant/60 bg-surface-container-lowest lg:border-l lg:border-t-0",
                  mobileTab === "write" && "hidden lg:block"
                )}
              >
                {previewLoading ? (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] text-on-surface-variant">
                    <Loader2 className="h-3 w-3 animate-spin" />
                  </span>
                ) : null}
                <div className="min-h-[58vh] px-4 py-4">
                  {content.trim() ? (
                    <div className="markdown markdown-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/60 bg-surface-container-low px-3 py-1.5 text-[11px] text-on-surface-variant">
              <div className="flex items-center gap-3">
                <span>{charCount} 字符</span>
                {dirty ? <span className="text-warning">未保存</span> : null}
              </div>
              <span>Markdown</span>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadFile(file);
              event.target.value = "";
            }}
          />
          <input
            ref={attachmentInputRef}
            type="file"
            accept=".pdf,.zip,.txt,.docx,.pptx,.xlsx"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadFile(file);
              event.target.value = "";
            }}
          />

          {uploadError ? (
            <p className="flex items-center gap-1 text-xs text-error">
              <AlertCircle className="h-3.5 w-3.5" />
              {uploadError}
            </p>
          ) : null}
        </div>

        <aside className="space-y-4">
          <Card className="p-4">
            <h2 className="text-sm font-semibold text-on-surface">文档信息</h2>
            <div className="mt-3 space-y-3">
              {categories.length ? (
                <Field label="分类">
                  <Select name="categoryId" defaultValue={initial.categoryId} className="h-10 text-xs">
                    <option value="">未分类</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}

              <Field label="标签">
                <Input
                  name="tags"
                  defaultValue={initial.tags}
                  placeholder="STM32, PCB, 电源"
                  className="h-10 text-xs"
                />
              </Field>

              <Field label="摘要">
                <Textarea
                  name="summary"
                  defaultValue={initial.summary}
                  placeholder="选填"
                  className="min-h-16 text-xs leading-6"
                />
              </Field>
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="text-sm font-semibold text-on-surface">模板</h2>
            <div className="mt-3 space-y-2">
              <Select
                value={templateId}
                onChange={(event) => setTemplateId(event.target.value)}
                className="h-10 text-xs"
                aria-label="选择模板"
              >
                <option value="">选择模板</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                variant="tonal"
                size="sm"
                className="w-full"
                onClick={applyTemplate}
                disabled={!templateId}
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
                套用
              </Button>
            </div>
          </Card>
        </aside>
      </div>
    </form>
  );
}

function ToolButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-on-surface/5 hover:text-on-surface"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
