/**
 * 创客七户社知识库 - 初始化数据
 *
 * 可安全重复执行：
 *  - 仅创建缺失的届别、通用模板与管理员账号
 *  - 不预置分类与示例文档，分类由管理员按需建立
 */
import pkg from "@prisma/client";
import bcrypt from "bcryptjs";

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || "admin").toLowerCase();
const ADMIN_NAME = process.env.ADMIN_NAME || "管理员";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "7hmakers@2026";

const START_YEAR = 2023;
const currentYear = new Date().getFullYear();
const cohorts = Array.from({ length: currentYear - START_YEAR + 1 }, (_, index) => ({
  label: `${START_YEAR + index}级`,
  year: START_YEAR + index,
  sortOrder: index + 1,
}));

const TEMPLATE_NAME = "交接文档模板";
const TEMPLATE_SLUG = "handover-guide";

const TEMPLATE_CONTENT = `## 这是什么

用几段话说明这份文档记录的项目、设备或岗位，以及读者在什么场景下会用到它。

## 当前状态

- 现在能正常运行 / 使用吗：
- 最近一次更新：
- 负责人或对接人：

## 关键信息

- 代码仓库、网盘、图纸、采购链接：
- 账号、密码的存放方式（不要直接写明文密码）：
- 相关文档：

## 操作步骤

1. 第一步
2. 第二步
3. 第三步

## 注意事项

- 容易出错的点：
- 必须遵守的规范：

## 待办

- [ ] 尚未完成的事项
`;

async function main() {
  for (const cohort of cohorts) {
    await prisma.cohort.upsert({
      where: { label: cohort.label },
      update: { year: cohort.year, sortOrder: cohort.sortOrder },
      create: cohort,
    });
  }

  const existingTemplate = await prisma.template.findUnique({ where: { slug: TEMPLATE_SLUG } });
  if (!existingTemplate) {
    await prisma.template.create({
      data: {
        name: TEMPLATE_NAME,
        slug: TEMPLATE_SLUG,
        content: TEMPLATE_CONTENT,
        sortOrder: 1,
      },
    });
  }

  const admin = await prisma.user.findUnique({ where: { username: ADMIN_USERNAME } });
  if (!admin) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await prisma.user.create({
      data: {
        username: ADMIN_USERNAME,
        name: ADMIN_NAME,
        passwordHash,
        role: "ADMIN",
      },
    });
    console.log(`已创建管理员账号：${ADMIN_USERNAME}`);
  }

  console.log("初始化完成");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
