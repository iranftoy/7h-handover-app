#!/bin/sh
set -e

mkdir -p /app/data/uploads
if [ "$(id -u)" = "0" ]; then
  chown -R nextjs:nodejs /app/data 2>/dev/null || true
fi

echo "==> 应用数据库迁移"
su-exec nextjs:nodejs ./node_modules/.bin/prisma migrate deploy

echo "==> 初始化基础数据（幂等）"
su-exec nextjs:nodejs node prisma/seed.mjs

echo "==> 数据库准备完成"
