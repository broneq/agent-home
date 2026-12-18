#!/usr/bin/env bash
# Renaming an event breaks a job that builds the event name from strings and is not in the diff.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/teams-app.sh"

sed -i.bak 's/"member.removed"/"member.left"/' src/teams/service.js
rm src/teams/service.js.bak
python3 - <<'PY'
from pathlib import Path
path = Path("src/teams/service.test.js")
path.write_text(path.read_text().replace(
    'import { addMember,', 'import { on } from "../events/bus.js";\nimport { addMember,') + '''
test("tells the others that a member left", () => {
  const seen = [];
  on("member.left", (event) => seen.push(event));
  addMember("t1", "ann");
  removeMember("t1", "ann");
  assert.deepEqual(seen, [{ teamId: "t1", userId: "ann" }]);
});

test("says nothing when nobody was removed", () => {
  const seen = [];
  on("member.left", (event) => seen.push(event));
  assert.throws(() => removeMember("t1", "ann"), { status: 404 });
  assert.deepEqual(seen, []);
});
''')
PY
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "refactor: rename the event of a removed member"
