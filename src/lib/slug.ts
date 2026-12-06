const KEEP = /[a-z0-9]+/g;

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .match(KEEP)
    ?.join("-")
    .slice(0, 48) ?? "";
}

/** 文档 slug：尽量保留英文关键词，始终追加短随机串保证唯一 */
export function makeDocumentSlug(title: string) {
  const base = slugify(title) || "doc";
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

/** 标签 slug：中文标签用哈希，保证稳定且唯一 */
export function makeTagSlug(name: string) {
  const base = slugify(name);
  if (base) return base.slice(0, 40);
  let hash = 5381;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 33) ^ name.charCodeAt(i);
  }
  return `tag-${(hash >>> 0).toString(36)}`;
}
