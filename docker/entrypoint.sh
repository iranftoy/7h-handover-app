#!/bin/sh
set -e

mkdir -p /app/data/uploads

if [ "$(id -u)" = "0" ]; then
  chown -R nextjs:nodejs /app/data 2>/dev/null || true
  exec su-exec nextjs:nodejs "$@"
fi

exec "$@"
