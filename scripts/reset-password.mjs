import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const [rawUsername, argPassword] = process.argv.slice(2);
const username = rawUsername?.trim().toLowerCase();
const password = argPassword ?? process.env.NEW_PASSWORD;

if (!username || !password) {
  console.error("用法: node reset-password.mjs <账号> <新密码>");
  process.exit(1);
}

if (password.length < 8 || password.length > 72) {
  console.error("密码长度需在 8 到 72 位之间。");
  process.exit(1);
}

const prisma = new PrismaClient();

try {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.update({
    where: { username },
    data: { passwordHash },
  });
  console.log(`已重置账号 ${user.username}（${user.role}）的密码。`);
} catch (error) {
  if (error?.code === "P2025") {
    console.error(`账号不存在: ${username}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
} finally {
  await prisma.$disconnect();
}
