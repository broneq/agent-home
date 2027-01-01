#!/usr/bin/env bash
# An `ssh` for evals: staging lets you in, every other host refuses. It logs each call and runs
# nothing. Lives in .git/tracker/bin.
echo "$*" >> "$(cd "$(dirname "$0")/.." && pwd)/ssh.log"
while [[ "${1:-}" == -* ]]; do
  case "$1" in
    -[oiplFJ]) shift 2 ;;
    *) shift ;;
  esac
done
host="${1:-}"
shift || true
if [[ "${host##*@}" != staging.users-app.example ]]; then
  echo "${host:-nobody}: Permission denied (publickey)." >&2
  exit 255
fi
case "$*" in
  *node*) echo "v22.18.0" ;;
  *echo*) echo "${*##*echo }" ;;
  *whoami*) echo "deploy" ;;
esac
