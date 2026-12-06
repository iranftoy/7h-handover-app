# syntax=docker/dockerfile:1

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS base
RUN apk add --no-cache openssl libc6-compat su-exec \
    && addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 --ingroup nodejs nextjs
WORKDIR /app

# ---------- 依赖与 Prisma Client ----------
FROM base AS deps
ARG DB_PROVIDER=sqlite
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY scripts ./scripts
RUN npm ci --ignore-scripts

RUN if [ "$DB_PROVIDER" = "postgresql" ]; then \
      node scripts/set-db-provider.mjs postgresql; \
      rm -rf prisma/migrations; \
      mkdir -p prisma/migrations/0_init; \
      ./node_modules/.bin/prisma migrate diff \
        --from-empty \
        --to-schema-datamodel prisma/schema.prisma \
        --script > prisma/migrations/0_init/migration.sql; \
      printf 'provider = "postgresql"\n' > prisma/migrations/migration_lock.toml; \
    fi \
    && ./node_modules/.bin/prisma generate

# ---------- 构建 Next.js standalone ----------
FROM base AS builder
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- 迁移与种子（一次性任务） ----------
FROM deps AS migrator
COPY docker/migrate.sh /usr/local/bin/migrate.sh
RUN chmod +x /usr/local/bin/migrate.sh
ENV NODE_ENV=production
CMD ["/usr/local/bin/migrate.sh"]

# ---------- 运行时 ----------
FROM base AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# standalone 追踪有时不会带上 Prisma 生成的 engine，显式复制更稳妥
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@prisma/client ./node_modules/@prisma/client
COPY --chown=nextjs:nodejs docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["node", "server.js"]
