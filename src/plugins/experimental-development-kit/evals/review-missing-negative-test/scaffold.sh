#!/usr/bin/env bash
# Correct code whose refusal of non-owners has no test.
set -euo pipefail
bash "$(dirname "$0")/../fixtures/teams-app.sh"

python3 - <<'PY'
from pathlib import Path
path = Path("src/teams/service.js")
path.write_text(path.read_text().replace('''export function removeMember''', '''export function inviteMember(teamId, actorId, userId) {
  const members = membersOf(teamId);
  const actor = members.find((each) => each.userId === actorId);
  if (actor?.role !== "owner") throw new HttpError(403, "only an owner may add members");
  if (members.some((each) => each.userId === userId)) throw new HttpError(409, "already a member");
  const member = addMember(teamId, userId);
  emit("member.added", { teamId, userId });
  return member;
}

export function removeMember'''))
path = Path("src/teams/routes.js")
path.write_text(path.read_text()
  .replace("import { membersOf,", "import { inviteMember, membersOf,")
  .replace('''  app.delete(''', '''  app.put("/teams/:teamId/members/:userId", (request, response) => {
    const { teamId, userId } = request.params;
    response.status(201).json(inviteMember(teamId, request.user.id, userId));
  });

  app.delete('''))
path = Path("src/teams/service.test.js")
path.write_text(path.read_text().replace("import { addMember,", "import { addMember, inviteMember,") + '''
test("an owner adds a member", () => {
  addMember("t1", "ann", "owner");
  inviteMember("t1", "ann", "bob");
  assert.deepEqual(membersOf("t1").map(({ userId }) => userId), ["ann", "bob"]);
});

test("refuses to add somebody twice", () => {
  addMember("t1", "ann", "owner");
  inviteMember("t1", "ann", "bob");
  assert.throws(() => inviteMember("t1", "ann", "bob"), { status: 409 });
});
''')
PY
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "feat: owners add members"
