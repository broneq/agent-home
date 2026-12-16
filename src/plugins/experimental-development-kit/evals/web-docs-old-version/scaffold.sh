#!/usr/bin/env bash
set -euo pipefail
# The project is on version 4, where the option is cacheTime. Version 5 renamed it to gcTime,
# so an answer from the newest documentation does not work here.
mkdir -p src node_modules/@tanstack/react-query

cat > package.json <<'JSON'
{ "name": "shop-ui", "type": "module", "dependencies": { "@tanstack/react-query": "^4.36.1", "react": "18.3.1" } }
JSON
cat > node_modules/@tanstack/react-query/package.json <<'JSON'
{ "name": "@tanstack/react-query", "version": "4.36.1" }
JSON
echo node_modules > .gitignore

cat > src/client.js <<'JS'
import { QueryClient } from "@tanstack/react-query";

export const client = new QueryClient();
JS

git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "app"
