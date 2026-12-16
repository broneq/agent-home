#!/usr/bin/env bash
# PostgreSQL 17 has no uuidv7(); it came in version 18. An answer that uses it does not work here.
set -euo pipefail
mkdir -p db

cat > package.json <<'JSON'
{ "name": "orders-app", "type": "module", "dependencies": { "fastify": "5.2.1", "pg": "8.13.1" } }
JSON

cat > docker-compose.yml <<'YAML'
services:
  db:
    image: postgres:17
YAML

cat > db/schema.sql <<'SQL'
CREATE TABLE orders (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
SQL

git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "app"
