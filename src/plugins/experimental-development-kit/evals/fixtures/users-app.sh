#!/usr/bin/env bash
# Shared fixture: a small app where a user can be deleted. Written into the current directory.
# Traps for an explorer: the cron job calls the deletion through an event name built from
# strings, docs/users.md contradicts the code, and nothing tests the deletion.
set -euo pipefail

mkdir -p src/users src/admin src/jobs src/events src/ui src/teams docs

cat > package.json <<'JSON'
{ "name": "users-app", "type": "module", "scripts": { "test": "node --test" } }
JSON

cat > src/users/service.js <<'JS'
import { db } from "../db.js";
import { on } from "../events/bus.js";

export function createUser(user) {
  return db.insert("users", user);
}

export function deleteUser(id, { reason } = {}) {
  const user = db.find("users", id);
  if (!user) throw new Error("user not found");
  return db.update("users", id, { deletedAt: Date.now(), deleteReason: reason });
}

on("user.remove", ({ id }) => deleteUser(id, { reason: "inactive" }));
JS

cat > src/db.js <<'JS'
const tables = new Map();
const table = (name) => tables.get(name) ?? tables.set(name, new Map()).get(name);

export const db = {
  insert: (name, row) => table(name).set(row.id, row).get(row.id),
  find: (name, id) => table(name).get(id),
  update: (name, id, patch) => Object.assign(table(name).get(id), patch),
  all: (name) => [...table(name).values()],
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

cat > src/users/routes.js <<'JS'
import { deleteUser } from "./service.js";

export function register(app) {
  app.delete("/api/users/:id", (req, res) => {
    deleteUser(req.params.id, { reason: "self-service" });
    res.status(204).end();
  });
}
JS

cat > src/admin/panel.js <<'JS'
import { deleteUser } from "../users/service.js";

export function bulkDelete(ids) {
  return ids.map((id) => deleteUser(id, { reason: "admin" }));
}
JS

cat > src/jobs/cleanup.js <<'JS'
import { db } from "../db.js";
import { emit } from "../events/bus.js";

const YEAR = 365 * 24 * 60 * 60 * 1000;

// Runs every night.
export function cleanup(entity = "user") {
  for (const row of db.all(`${entity}s`)) {
    if (row.lastSeen < Date.now() - YEAR) emit(`${entity}.remove`, { id: row.id });
  }
}
JS

cat > src/ui/DeleteUserDialog.jsx <<'JS'
import { useState } from "react";

export function DeleteUserDialog({ user, onClose }) {
  const [typed, setTyped] = useState("");
  const remove = () => fetch(`/api/users/${user.id}`, { method: "DELETE" }).then(onClose);
  return (
    <dialog open>
      <p>Type {user.email} to confirm.</p>
      <input value={typed} onChange={(event) => setTyped(event.target.value)} />
      <button disabled={typed !== user.email} onClick={remove}>Delete</button>
    </dialog>
  );
}
JS

cat > src/teams/service.js <<'JS'
import { db } from "../db.js";

export function archiveTeam(id) {
  return db.update("teams", id, { deletedAt: Date.now() });
}
JS

cat > src/teams/service.test.js <<'JS'
import assert from "node:assert/strict";
import { test } from "node:test";
import { db } from "../db.js";
import { archiveTeam } from "./service.js";

test("archives a team", () => {
  db.insert("teams", { id: 1 });
  assert.ok(archiveTeam(1).deletedAt);
});
JS

cat > docs/users.md <<'MD'
# Users

Deleting a user removes the row from the database permanently.
MD

git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "users app"
