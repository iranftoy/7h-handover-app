import { unified } from "unified";
import type { Plugin } from "unified";
import type { Root, RootContent, ElementContent } from "hast";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";
import GithubSlugger from "github-slugger";

export type TocItem = { id: string; text: string; depth: 2 | 3 };

function textContent(node: RootContent | Root): string {
  if (node.type === "text") return node.value;
  if ("children" in node && Array.isArray(node.children)) {
    return node.children.map((child) => textContent(child as RootContent)).join("");
  }
  return "";
}

const HEADING = /^h[1-6]$/;

type SecretOptions = {
  values?: Record<string, string>;
  canView?: boolean;
};

const SECRET_REF = /\{\{\s*secret\s*:\s*([a-z0-9][a-z0-9_-]{0,63})\s*\}\}/gi;

function secretNode(key: string, value: string | undefined, canView: boolean): ElementContent {
  const visible = canView && typeof value === "string" && value.length > 0;
  const children: ElementContent[] = [
    {
      type: "element",
      tagName: "span",
      properties: { className: ["secret-ref-key"] },
      children: [{ type: "text", value: key }],
    },
    visible
      ? {
          type: "element",
          tagName: "code",
          properties: {},
          children: [{ type: "text", value }],
        }
      : {
          type: "element",
          tagName: "span",
          properties: { className: ["secret-ref-lock"] },
          children: [{ type: "text", value: canView ? "未配置" : "仅管理员可见" }],
        },
  ];

  return {
    type: "element",
    tagName: "span",
    properties: {
      className: ["secret-ref", visible ? "secret-ref-visible" : "secret-ref-locked"],
      title: visible ? `Secret: ${key}` : "该内容仅管理员可见",
    },
    children,
  };
}

const rehypeSecrets: Plugin<[SecretOptions], Root> = (options) => (tree) => {
  const values = options?.values ?? {};
  const canView = Boolean(options?.canView);

  function walk(node: Root | RootContent) {
    if (!("children" in node) || !Array.isArray(node.children)) return;
    if (node.type === "element" && (node.tagName === "pre" || node.tagName === "code")) return;

    const children = node.children;
    for (let index = children.length - 1; index >= 0; index -= 1) {
      const child = children[index];
      if (child.type !== "text") {
        walk(child);
        continue;
      }

      const pattern = new RegExp(SECRET_REF.source, "gi");
      const parts: ElementContent[] = [];
      let lastIndex = 0;
      for (const match of child.value.matchAll(pattern)) {
        const start = match.index ?? 0;
        if (start > lastIndex) {
          parts.push({ type: "text", value: child.value.slice(lastIndex, start) });
        }
        const key = (match[1] ?? "").toLowerCase();
        parts.push(secretNode(key, values[key], canView));
        lastIndex = start + match[0].length;
      }
      if (lastIndex === 0) continue;
      if (lastIndex < child.value.length) {
        parts.push({ type: "text", value: child.value.slice(lastIndex) });
      }
      children.splice(index, 1, ...parts);
    }
  }

  walk(tree);
};

const rehypeDocEnhance: Plugin<[], Root> = () => (tree, file) => {
  const slugger = new GithubSlugger();
  const headings: TocItem[] = [];

  function walk(node: Root | RootContent) {
    if (!("children" in node) || !Array.isArray(node.children)) return;
    const children = node.children;

    for (let index = children.length - 1; index >= 0; index -= 1) {
      const child = children[index];

      if (child.type === "element") {
        if (HEADING.test(child.tagName)) {
          const text = textContent(child).trim() || "小节";
          const id = slugger.slug(text);
          child.properties = { ...(child.properties ?? {}), id };
          if (child.tagName === "h2" || child.tagName === "h3") {
            headings.push({ id, text, depth: child.tagName === "h2" ? 2 : 3 });
          }
        }

        if (child.tagName === "img") {
          child.properties = {
            ...(child.properties ?? {}),
            loading: "lazy",
            decoding: "async",
          };
        }

        if (child.tagName === "table") {
          const table = child as Extract<RootContent, { type: "element" }>;
          const thead = table.children.find(
            (node): node is Extract<RootContent, { type: "element" }> =>
              node.type === "element" && node.tagName === "thead"
          );
          const headerRow = thead?.children.find(
            (node): node is Extract<RootContent, { type: "element" }> =>
              node.type === "element" && node.tagName === "tr"
          );
          const headers = (headerRow?.children ?? [])
            .filter((node): node is Extract<RootContent, { type: "element" }> => node.type === "element" && node.tagName === "th")
            .map((node) => textContent(node).trim());

          if (headers.length) {
            for (const section of table.children) {
              if (section.type !== "element" || section.tagName !== "tbody") continue;
              for (const row of section.children) {
                if (row.type !== "element" || row.tagName !== "tr") continue;
                let column = 0;
                for (const cell of row.children) {
                  if (cell.type !== "element" || cell.tagName !== "td") continue;
                  const label = headers[column];
                  cell.properties = {
                    ...(cell.properties ?? {}),
                    "data-label": label || "",
                  };
                  column += 1;
                }
              }
            }
          }

          const wrapped = {
            type: "element",
            tagName: "div",
            properties: { className: ["table-wrap"] },
            children: [child],
          } as RootContent;
          children[index] = wrapped;
          continue;
        }
      }

      walk(child);
    }
  }

  walk(tree);

  headings.reverse();
  const data = file.data as { headings?: TocItem[] };
  data.headings = headings;
};

export type MarkdownOptions = {
  secrets?: Record<string, string>;
  canViewSecrets?: boolean;
};

export async function renderMarkdown(
  markdown: string,
  options: MarkdownOptions = {}
): Promise<{ html: string; headings: TocItem[] }> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype)
    .use(rehypeDocEnhance)
    .use(rehypeSecrets, {
      values: options.secrets,
      canView: options.canViewSecrets,
    })
    .use(rehypeHighlight, { detect: false, ignoreMissing: true })
    .use(rehypeKatex)
    .use(rehypeStringify)
    .process(markdown);

  const headings = (file.data as { headings?: TocItem[] }).headings ?? [];
  return { html: String(file), headings };
}
