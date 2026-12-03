#!/bin/sh
# Prints what add-repo needs about the current repository and the repo map
# files, one "key: value" per line. Run from anywhere inside the repository.
set -eu

# scripts/ -> add-repo/ -> repos/ -> skills/ -> agent-home root; -P follows the
# ~/.claude/skills symlinks back into the checkout.
here=$(cd -P "$(dirname "$0")" && pwd)
home_repo=$(cd -P "$here/../../../.." && pwd)
public_map="$home_repo/REPOS.md"
local_map="$HOME/.config/agent-home/repos.local.md"

main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
source=$(git -C "$main" remote get-url origin 2>/dev/null || echo none)
# shellcheck disable=SC2088 # a literal ~ is what goes into the map entry
case "$main" in
  "$HOME"/*) shown="~/${main#"$HOME"/}" ;;
  *) shown="$main" ;;
esac

echo "checkout: $main"
echo "path: $shown"
echo "source: $source"
echo "name: $(basename "$main" | tr '[:upper:]' '[:lower:]')"
echo "public-map: $public_map"
echo "local-map: $local_map$([ -f "$local_map" ] || echo ' (missing)')"
for map in "$public_map" "$local_map"; do
  [ -f "$map" ] || continue
  grep -n -F -x -- "- path: $shown" "$map" | sed "s|^|already-listed: $map:|" || true
done
