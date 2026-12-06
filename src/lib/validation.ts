import { z } from "zod";

const username = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "账号至少 2 个字符")
  .max(24, "账号最多 24 个字符")
  .regex(/^[\p{L}\p{N}_.-]+$/u, "账号只能包含文字、数字、下划线、点或连字符");

export const loginSchema = z.object({
  username,
  password: z.string().min(1, "请输入密码"),
});

export const registerSchema = z
  .object({
    username,
    name: z.string().trim().min(2, "姓名至少 2 个字符").max(24, "姓名最多 24 个字符"),
    password: z.string().min(8, "密码至少 8 位").max(72, "密码最多 72 位"),
    confirm: z.string(),
    code: z.string().trim().min(4, "请填写邀请码").max(40, "邀请码过长"),
  })
  .refine((data) => data.password === data.confirm, {
    message: "两次输入的密码不一致",
    path: ["confirm"],
  });

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "请输入当前密码"),
    password: z.string().min(8, "新密码至少 8 位").max(72, "密码最多 72 位"),
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    message: "两次输入的新密码不一致",
    path: ["confirm"],
  });

export const documentSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, "标题至少 2 个字符").max(80, "标题最多 80 个字符"),
  summary: z.string().trim().max(200, "摘要最多 200 个字符").default(""),
  content: z.string().max(500_000, "正文过长").default(""),
  categoryId: z.string().trim().optional(),
  tags: z.string().trim().max(200, "标签过长").default(""),
});

export const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "请填写分类名称").max(20, "名称最多 20 个字符"),
  slug: z
    .string()
    .trim()
    .max(40)
    .regex(/^[a-z0-9-]*$/, "slug 只能包含小写字母、数字和连字符")
    .default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const templateSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "请填写模板名称").max(40),
  content: z.string().min(1, "模板内容不能为空").max(50_000),
  categoryId: z.string().trim().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const inviteSchema = z.object({
  role: z.enum(["MEMBER", "ADMIN"]).default("MEMBER"),
  maxUses: z.coerce.number().int().min(1).max(50).default(1),
  note: z.string().trim().max(60).default(""),
  expiresInDays: z.coerce.number().int().min(1).max(365).default(30),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "姓名至少 2 个字符").max(24, "姓名最多 24 个字符"),
  cohortId: z.string().trim().optional(),
});

export const secretSchema = z.object({
  key: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "请填写 secret 标识")
    .max(64, "标识最多 64 个字符")
    .regex(/^[a-z0-9][a-z0-9_-]*$/, "标识只能包含小写字母、数字、下划线或连字符"),
  label: z.string().trim().max(60, "备注最多 60 个字符").default(""),
  value: z.string().min(1, "请填写值").max(4000, "值最多 4000 个字符"),
});

export const secretUpdateSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().max(60, "备注最多 60 个字符").default(""),
  value: z.string().min(1, "请填写值").max(4000, "值最多 4000 个字符"),
});

export const memberSchema = z.object({
  username,
  name: z.string().trim().min(2, "姓名至少 2 个字符").max(24),
  password: z.string().min(8, "密码至少 8 位").max(72),
  role: z.enum(["MEMBER", "ADMIN"]).default("MEMBER"),
  cohortId: z.string().trim().optional(),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}

/** "STM32, PCB 电源" -> ["STM32","PCB","电源"] */
export function parseTags(input: string) {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of input.split(/[,，、;；\s]+/)) {
    const name = raw.trim();
    if (!name || name.length > 20) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(name);
    if (tags.length >= 8) break;
  }
  return tags;
}
