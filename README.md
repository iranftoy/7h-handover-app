# 创客七户社 · 交接知识库

面向社团换届交接的内部文档库。全站登录，成员撰写与提交文档，管理员审核发布。

## 功能

- 账号密码登录、邀请码注册、管理员创建账号
- 文档 Markdown 编写、实时预览、图片上传、附件链接
- 文档审核：成员提交新文档或修改已发布文档，管理员通过后上线
- 分类、届别、标签筛选；全站搜索框
- 深色 / 浅色主题，桌面与移动端适配
- 管理员：文档管理、审核、分类/标签、模板、成员、邀请码
- Secrets：正文中以 `{{secret:key}}` 引用，管理员可见真实值，普通成员只看到「仅管理员可见」
- 一键导出全部文档为 Markdown 压缩包（含附件）

## 技术栈

- Next.js 15（App Router）+ React 19 + TypeScript
- Tailwind CSS v4（Material Design 3 风格）
- Prisma + SQLite（默认），可切换 PostgreSQL
- 登录态：JWT（jose）+ HttpOnly Cookie；密码 bcrypt

## 本地启动

要求 Node.js 20+。

```bash
npm install --ignore-scripts
npx prisma generate
cp .env.example .env
npx prisma migrate deploy
npm run db:seed
npm run dev
```

打开 <http://localhost:3000>。默认管理员账号 `admin`，密码 `7hmakers@2026`（可在 `.env` 中通过 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 修改，仅首次 seed 生效）。

常用命令：

```bash
npm run typecheck     # 类型检查
npm run build         # 生产构建
npm run start         # 启动生产构建
npm run db:migrate    # 开发期创建迁移
npm run db:seed       # 初始化届别（2023 至当前年份）、模板、管理员
npm run db:studio     # Prisma Studio
```

## Docker Compose 部署

```bash
cp .env.example .env
# 修改 AUTH_SECRET、ADMIN_PASSWORD，可选 APP_PORT
docker compose up -d --build
```

启动流程：`migrate` 容器执行数据库迁移与 seed，成功后 `app` 容器启动，访问 `http://服务器地址:3000`。

数据保存在宿主 `./data/`（数据库 `app.db`、上传文件 `uploads/`）。换届迁移时打包整个 `data/` 目录复制到新服务器即可。

常用操作：

```bash
docker compose logs -f app
docker compose down
docker compose up -d --build
```

## 线上环境（docs.7hmakers.com）

生产部署在 `43.138.154.7` 的 `/srv/containers/7h-docs`，由宿主机已有的 Traefik（外部网络 `traefik`、证书解析器 `myresolver`）反代到应用容器。线上使用 `docker-compose.prod.yml` 叠加 Traefik 路由标签，应用只绑定 `127.0.0.1:3900`，不直接暴露 3000。

服务器上同时保留 `docker-compose.override.yml`（Docker Compose 会自动加载），所以直接执行 `docker compose up -d` 也会带上 Traefik 配置；不要删除这个文件，否则重启后域名会返回 404。

每次修改后在本地执行：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-remote.ps1
```

脚本会打包源码（排除 `node_modules`、`.next`、`data`、`.env`），上传到服务器，保留线上的 `.env` 和 `data/`，然后重新构建并启动容器。

查看线上状态：

```bash
ssh iranftoy@43.138.154.7
cd /srv/containers/7h-docs
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f app
```

首次部署或空库初始化时，`migrate` 容器会读取 `.env` 中的 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 创建管理员；已有数据库不会重置密码。

### 从 GitHub 更新

代码仓库：`https://github.com/iranftoy/7h-handover-app`。

服务器首次改为从仓库拉取时，保留现有 `.env` 与 `data/`，在 `/srv/containers/7h-docs` 执行：

```bash
git init
git remote add origin git@github.com:iranftoy/7h-handover-app.git
git fetch origin
git checkout -f main
```

之后每次更新只需在服务器执行：

```bash
./scripts/pull-deploy.sh
```

脚本会 `git pull --ff-only`，再用 `docker-compose.yml` + `docker-compose.prod.yml`（以及自动加载的 `docker-compose.override.yml`）重建并启动容器。`.env`、`data/`、`.next/` 都在 `.gitignore` 中，不会被覆盖。

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | `file:../data/dev.db` | 本地 SQLite 路径；容器内为 `file:/app/data/app.db` |
| `AUTH_SECRET` | 开发回退值 | JWT 签名密钥，生产必须设置随机值 |
| `UPLOAD_DIR` | `./data/uploads` | 上传文件目录 |
| `ADMIN_USERNAME` | `admin` | 首次 seed 创建的管理员账号 |
| `ADMIN_NAME` | `管理员` | 管理员显示名 |
| `ADMIN_PASSWORD` | `7hmakers@2026` | 管理员初始密码 |
| `APP_PORT` | `3000` | Docker 映射到宿主机的端口 |
| `COOKIE_SECURE` | `false` | HTTPS 部署时设为 `true` |

生成密钥：

```bash
openssl rand -hex 32
```

## 使用 PostgreSQL

项目默认使用 SQLite。切换 PostgreSQL 时需重新生成迁移（两种数据库的迁移 SQL 不通用）：

1. 修改 `prisma/schema.prisma` 的 `provider = "postgresql"`，或运行 `npm run db:provider postgresql`。
2. 设置 `DATABASE_URL` 为 PostgreSQL 连接串。
3. 删除旧迁移并生成新迁移：`rm -rf prisma/migrations && npx prisma migrate dev --name init`。
4. 运行 `npm run db:seed`。

使用 Docker 时可直接采用 `docker-compose.postgres.yml`：

```bash
docker compose -f docker-compose.postgres.yml up -d --build
```

## 角色与审核

- 普通社员：查看已发布文档，创建草稿并提交审核；可对已发布文档提交修改稿。
- 管理员：发布、退回、归档、置顶、删除文档；管理分类、标签、模板、成员、邀请码与 Secrets。
- 成员修改已发布文档时，线上保留原版本；管理员在「审核」页通过后内容才更新，退回则保留修改稿供作者继续修改，原文不变。

## Secrets

管理员在「管理后台 → Secrets」创建、修改、删除键值。文档正文用下面的形式引用：

```markdown
仓库访问令牌：{{secret:github-token}}
```

- 管理员阅读文档或预览时显示真实值；普通成员只看到「仅管理员可见」。
- 值只在服务端渲染时注入，不会写入文档正文、版本快照或导出压缩包；导出只包含 `{{secret:key}}` 占位符。
- 普通成员无法访问 Secrets 管理页，也不能通过预览接口读取值。
- 修改 secret 后刷新文档页即可看到新值。

## 数据导出与备份

- 后台「数据」页可下载全部文档的 Markdown 压缩包（含 `assets/` 附件、索引与 `meta.json`）。
- 完整备份：打包 `data/` 目录（SQLite 数据库 + 上传文件）。
- 导出不包含账号、邀请码与审核记录。

## 目录结构

```
prisma/            schema、迁移、seed
src/app/           页面与 API 路由
src/components/    UI、编辑器、文档、后台组件
src/lib/           数据库、认证、Markdown、校验等
src/server/actions Server Actions
docker/            容器入口与迁移脚本
scripts/           数据库 provider 切换脚本
data/              SQLite 与上传文件（不提交）
```

## 重置管理员密码

在服务器 `/srv/containers/7h-docs` 下执行。先停应用，避免 SQLite 同时写入：

```bash
cd /srv/containers/7h-docs
docker compose stop app

read -r -s -p "新密码: " NEW_PASSWORD; echo
docker run --rm \
  -v "$PWD/data:/app/data" \
  -v "$PWD/scripts/reset-password.mjs:/app/reset-password.mjs:ro" \
  -e DATABASE_URL='file:/app/data/app.db' \
  -e NEW_PASSWORD \
  --entrypoint node \
  7h-handover-migrate /app/reset-password.mjs admin
unset NEW_PASSWORD

sudo chown -R 1001:1001 data
docker compose start app
```

密码长度需为 8–72 位。脚本位于 `scripts/reset-password.mjs`，会直接更新指定账号的 `passwordHash`，不修改其他数据。若提示镜像不存在，先执行 `docker compose build migrate`。

## 常见问题

**登录提示账号或密码错误**：确认账号为用户名（非邮箱），默认 `admin`；密码为 `.env` 中的 `ADMIN_PASSWORD`，仅在首次 seed 时写入。

**修改了 ADMIN_PASSWORD 但不生效**：seed 不会重置已存在账号的密码，请在后台成员管理中重置，或删除数据库后重新初始化。

**上传失败**：图片单张不超过 6 MB，附件不超过 20 MB；确认 `UPLOAD_DIR` 可写。

**HTTPS 下无法保持登录**：设置 `COOKIE_SECURE=true`。

**忘记管理员密码**：按上面的「重置管理员密码」操作，不要删除数据库。
