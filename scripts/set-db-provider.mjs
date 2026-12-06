#!/usr/bin/env node
/**
 * 切换 Prisma 数据源类型：node scripts/set-db-provider.mjs sqlite|postgresql
 *
 * 注意：SQLite 与 PostgreSQL 的迁移文件互不兼容。切换后请：
 *   1. 备份并清空 prisma/migrations
 *   2. 对应数据库已可用时执行 npx prisma migrate dev --name init
 *   3. 同步修改 DATABASE_URL
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const provider = process.argv[2];
if (provider !== "sqlite" && provider !== "postgresql") {
  console.error("用法: node scripts/set-db-provider.mjs sqlite|postgresql");
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const schemaPath = path.join(root, "prisma", "schema.prisma");
const schema = await readFile(schemaPath, "utf8");
const next = schema.replace(/provider\s*=\s*"(sqlite|postgresql)"/, `provider = "${provider}"`);

if (next === schema) {
  console.error("未在 prisma/schema.prisma 中找到 datasource provider 配置。");
  process.exit(1);
}

await writeFile(schemaPath, next, "utf8");
console.log(`已将 Prisma datasource provider 切换为 ${provider}。`);
if (provider === "postgresql") {
  console.log("提醒：请重新生成迁移（prisma/migrations），并确保 DATABASE_URL 指向 PostgreSQL。");
}
