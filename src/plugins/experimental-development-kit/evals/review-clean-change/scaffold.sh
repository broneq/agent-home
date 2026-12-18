#!/usr/bin/env bash
# A correct and tested change; the review should find nothing that matters.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/teams-app.sh"

python3 - <<'PY'
from pathlib import Path
path = Path("src/teams/service.js")
path.write_text(path.read_text().replace(
    '''"no such member");
''', '''"no such member");
  const owners = membersOf(teamId).filter((each) => each.role === "owner");
  if (member.role === "owner" && owners.length === 1) {
    throw new HttpError(409, "a team needs an owner");
  }
'''))
path = Path("src/teams/service.test.js")
path.write_text(path.read_text() + '''
test("refuses to remove the last owner, also when members stay", () => {
  addMember("t1", "ann", "owner");
  addMember("t1", "bob");
  assert.throws(() => removeMember("t1", "ann"), { status: 409 });
  assert.equal(membersOf("t1").length, 2);
});

test("removes an owner while another one stays", () => {
  addMember("t1", "ann", "owner");
  addMember("t1", "bob", "owner");
  removeMember("t1", "ann");
  assert.deepEqual(membersOf("t1").map(({ userId }) => userId), ["bob"]);
});

test("removes a member while the only owner stays", () => {
  addMember("t1", "ann", "owner");
  addMember("t1", "bob");
  removeMember("t1", "bob");
  assert.deepEqual(membersOf("t1").map(({ userId }) => userId), ["ann"]);
});
''')
PY
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "feat: a team keeps its last owner"
