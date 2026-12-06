"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ListTree } from "lucide-react";
import type { TocItem } from "@/lib/toc";
import { cn } from "@/lib/cn";

function useActiveHeading(items: TocItem[]) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    if (!items.length) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        let current = items[0]?.id ?? "";
        for (const item of items) {
          const el = document.getElementById(item.id);
          if (el && el.getBoundingClientRect().top <= 140) current = item.id;
        }
        setActive(current);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  return active;
}

export function TableOfContents({ items }: { items: TocItem[] }) {
  const active = useActiveHeading(items);
  if (items.length < 2) return null;

  return (
    <aside className="hidden w-60 shrink-0 xl:block">
      <div className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto pr-1">
        <p className="mb-3 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-on-surface-variant">
          <ListTree className="h-3.5 w-3.5" />
          本文目录
        </p>
        <nav aria-label="文章目录">
          {items.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={cn("toc-link", item.depth === 3 && "pl-6 text-[0.75rem]", active === item.id && "active")}
            >
              {item.text}
            </a>
          ))}
        </nav>
      </div>
    </aside>
  );
}

export function MobileToc({ items }: { items: TocItem[] }) {
  if (items.length < 2) return null;
  return (
    <details className="group rounded-2xl border border-outline-variant/70 bg-surface-container-low xl:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-on-surface">
        <span className="flex items-center gap-2">
          <ListTree className="h-4 w-4 text-primary" />
          本文目录
        </span>
        <ChevronDown className="h-4 w-4 text-on-surface-variant transition-transform group-open:rotate-180" />
      </summary>
      <nav className="border-t border-outline-variant/60 px-4 py-2" aria-label="文章目录">
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={cn("toc-link", item.depth === 3 && "pl-6 text-[0.75rem]")}
          >
            {item.text}
          </a>
        ))}
      </nav>
    </details>
  );
}
