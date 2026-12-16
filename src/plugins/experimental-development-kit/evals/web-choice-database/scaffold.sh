#!/usr/bin/env bash
set -euo pipefail

mkdir -p src docs/adr

cat > package.json <<'JSON'
{ "name": "orders-app", "type": "module", "dependencies": { "fastify": "5.2.1", "pg": "8.13.1" } }
JSON

cat > docker-compose.yml <<'YAML'
services:
  db:
    image: postgres:17
YAML

cat > docs/adr/0001-one-database.md <<'MD'
# One PostgreSQL database

The team has no operations staff, so everything is kept in one managed PostgreSQL 17.
MD

cat > src/db.js <<'JS'
import pg from "pg";

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
JS

git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "app"
