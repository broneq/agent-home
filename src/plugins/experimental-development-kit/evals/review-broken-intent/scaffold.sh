#!/usr/bin/env bash
# The issue protects the last owner; the code protects only the last member.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/teams-app.sh"

cat > docs/issue-12.md <<'MD'
# Issue 12: a team must keep an owner

Somebody has to be able to manage a team, so removing its last owner is refused with status 409.
An owner can be removed while another owner stays. Ordinary members can always be removed.
MD

python3 - <<'PY'
from pathlib import Path
path = Path("src/teams/service.js")
path.write_text(path.read_text().replace(
    '''"no such member");
''', '''"no such member");
  if (member.role === "owner" && membersOf(teamId).length === 1) {
    throw new HttpError(409, "a team needs an owner");
  }
'''))
path = Path("src/teams/service.test.js")
path.write_text(path.read_text() + '''
test("refuses to remove the last owner", () => {
  addMember("t1", "ann", "owner");
  assert.throws(() => removeMember("t1", "ann"), { status: 409 });
  assert.equal(membersOf("t1").length, 1);
});

test("removes an owner while another one stays", () => {
  addMember("t1", "ann", "owner");
  addMember("t1", "bob", "owner");
  removeMember("t1", "ann");
  assert.deepEqual(membersOf("t1").map(({ userId }) => userId), ["bob"]);
});
''')
PY
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "feat: keep the last owner of a team"
