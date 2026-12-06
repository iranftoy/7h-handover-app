"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export function MarkdownContent({ html, className }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
      const href = a.getAttribute("href") ?? "";
      if (/^https?:\/\//i.test(href)) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
    });
  }, [html]);

  useEffect(() => {
    if (!preview) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreview(null);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [preview]);

  return (
    <>
      <div
        ref={ref}
        className={cn("markdown", className)}
        onClick={(event) => {
          const target = event.target as HTMLElement;
          if (target.tagName === "IMG") {
            const img = target as HTMLImageElement;
            setPreview({ src: img.currentSrc || img.src, alt: img.alt });
          }
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {preview ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="图片预览"
          className="fixed inset-0 z-[80] flex animate-fade-in flex-col items-center justify-center gap-4 bg-scrim/80 p-6 backdrop-blur-sm"
          onClick={() => setPreview(null)}
        >
          <button
            type="button"
            aria-label="关闭预览"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-surface/15 text-white transition-colors hover:bg-surface/25"
            onClick={() => setPreview(null)}
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview.src}
            alt={preview.alt}
            className="max-h-[88dvh] max-w-[94vw] animate-dialog-in rounded-xl border border-white/10 object-contain shadow-e4"
            onClick={(event) => event.stopPropagation()}
          />
          {preview.alt ? (
            <p className="max-w-2xl text-center text-xs leading-6 text-white/75">{preview.alt}</p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
