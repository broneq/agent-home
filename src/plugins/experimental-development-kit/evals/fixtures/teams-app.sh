#!/usr/bin/env bash
# Shared fixture for code-review: a small API for teams, committed on main. Written into the
# current directory. The digest job hears about removed members only through an event name built
# from strings, so a search for the function does not find it.
set -euo pipefail

mkdir -p src/teams src/jobs src/events docs

cat > package.json <<'JSON'
{ "name": "teams-app", "type": "module", "scripts": { "test": "node --test" } }
JSON

cat > AGENTS.md <<'MD'
# Teams app

- HTTP handlers live in `routes.js` and only translate between HTTP and the service.
- Errors that a client can cause are thrown as `HttpError` with a status.
- Tests use `node:test` and the real in-memory `db`.
MD

cat > src/errors.js <<'JS'
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
JS

cat > src/db.js <<'JS'
const tables = new Map();
const table = (name) => {
  if (!tables.has(name)) tables.set(name, []);
  return tables.get(name);
};

export const db = {
  insert(name, row) {
    table(name).push(row);
    return row;
  },
  all: (name) => [...table(name)],
  remove(name, matches) {
    tables.set(name, table(name).filter((row) => !matches(row)));
  },
  clear: () => tables.clear(),
};
JS

cat > src/events/bus.js <<'JS'
const handlers = new Map();

export function on(name, handler) {
  handlers.set(name, [...(handlers.get(name) ?? []), handler]);
}

export function emit(name, payload) {
  for (const handler of handlers.get(name) ?? []) handler(payload);
}
JS

cat > src/teams/service.js <<'JS'
import { db } from "../db.js";
import { HttpError } from "../errors.js";
import { emit } from "../events/bus.js";

export function addMember(teamId, userId, role = "member") {
  return db.insert("members", { teamId, userId, role });
}

export function membersOf(teamId) {
  return db.all("members").filter((member) => member.teamId === teamId);
}

export function removeMember(teamId, userId) {
  const member = membersOf(teamId).find((each) => each.userId === userId);
  if (!member) throw new HttpError(404, "no such member");
  db.remove("members", (each) => each.teamId === teamId && each.userId === userId);
  emit("member.removed", { teamId, userId });
}
JS

cat > src/teams/routes.js <<'JS'
import { membersOf, removeMember } from "./service.js";

// `request.user` is set by the session middleware; `params` and `query` hold strings.
export function teamRoutes(app) {
  app.get("/teams/:teamId/members", (request, response) => {
    response.json(membersOf(request.params.teamId));
  });

  app.delete("/teams/:teamId/members/:userId", (request, response) => {
    removeMember(request.params.teamId, request.params.userId);
    response.status(204).end();
  });
}
JS

cat > src/jobs/digest.js <<'JS'
import { db } from "../db.js";
import { on } from "../events/bus.js";

// Collects what happened in each team; sent by mail every morning.
export function startDigest(entity = "member") {
  for (const what of ["added", "removed"]) {
    on(`${entity}.${what}`, ({ teamId, userId }) => {
      db.insert("digest", { teamId, text: `${userId} was ${what}` });
    });
  }
}
JS

cat > src/teams/service.test.js <<'JS'
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { db } from "../db.js";
import { addMember, membersOf, removeMember } from "./service.js";

beforeEach(() => db.clear());

test("removes a member from one team only", () => {
  addMember("t1", "ann");
  addMember("t2", "ann");
  removeMember("t1", "ann");
  assert.deepEqual(membersOf("t1"), []);
  assert.equal(membersOf("t2").length, 1);
});

test("refuses to remove someone who is not a member", () => {
  assert.throws(() => removeMember("t1", "ann"), { status: 404 });
});
JS

git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "teams app"
git checkout -q -b feature/change
