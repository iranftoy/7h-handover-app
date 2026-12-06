#!/bin/sh
set -eu

# Run on the server after the first git-based checkout:
#   cd /srv/containers/7h-docs
#   ./scripts/pull-deploy.sh
#
# .env and data/ are intentionally ignored by git and stay on the server.

cd /srv/containers/7h-docs
git pull --ff-only
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build --remove-orphans
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
