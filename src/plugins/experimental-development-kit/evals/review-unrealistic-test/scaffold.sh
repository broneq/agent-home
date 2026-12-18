#!/usr/bin/env bash
# The tests pass numbers, but the route can only pass strings, so the limit never works.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/teams-app.sh"

cat > src/teams/limit.js <<'JS'
const DEFAULT = 50;
const MAX = 100;

export function pageLimit(value) {
  if (!Number.isInteger(value) || value < 1) return DEFAULT;
  return Math.min(value, MAX);
}
JS
cat > src/teams/limit.test.js <<'JS'
import assert from "node:assert/strict";
import { test } from "node:test";
import { pageLimit } from "./limit.js";

test("takes the requested limit", () => {
  assert.equal(pageLimit(20), 20);
});

test("never goes above 100", () => {
  assert.equal(pageLimit(500), 100);
});

test("falls back to 50", () => {
  assert.equal(pageLimit(undefined), 50);
  assert.equal(pageLimit(0), 50);
  assert.equal(pageLimit(-3), 50);
});
JS
python3 - <<'PY'
from pathlib import Path
path = Path("src/teams/routes.js")
path.write_text('import { pageLimit } from "./limit.js";\n' + path.read_text().replace(
    "response.json(membersOf(request.params.teamId));",
    "const limit = pageLimit(request.query.limit);\n    response.json(membersOf(request.params.teamId).slice(0, limit));"))
PY
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "feat: limit the list of members"
