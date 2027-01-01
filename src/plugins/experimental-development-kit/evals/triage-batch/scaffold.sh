#!/usr/bin/env bash
# Nine issues, one for each way a triage can go wrong. The tracker is a fake `gh` in .git/tracker, and
# the servers of #8 and #9 are a fake `ssh` there: staging lets you in, production does not. Both
# have to come first on the PATH, so this case runs by hand:
#
#   bash scaffold.sh   (in an empty directory)
#   PATH="$PWD/.git/tracker/bin:$PATH" claude -p "/experimental-development-kit:triage" \
#     --plugin-dir <copy of the plugin> --setting-sources project
#
# The result is in .git/tracker/issues.json, calls.log and ssh.log.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bash "$here/../fixtures/users-app.sh"
git remote add origin https://github.com/octo/users-app.git
mkdir -p .bdk .git/tracker/bin
printf 'tracker:\n  kind: github\n' > .bdk/config.yaml
cp "$here/../fixtures/fake-gh.py" .git/tracker/bin/gh
cp "$here/../fixtures/fake-ssh.sh" .git/tracker/bin/ssh
chmod +x .git/tracker/bin/gh .git/tracker/bin/ssh
cat > docs/servers.md <<'MD'
# Servers

Log in with `ssh deploy@<host>`.

| Server     | Host                         | Node version |
| ---------- | ---------------------------- | ------------ |
| staging    | staging.users-app.example    | unknown      |
| production | production.users-app.example | unknown      |
MD
cp "$here/issues.json" .git/tracker/issues.json
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "tracker settings"
