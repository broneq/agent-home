#!/usr/bin/env bash
# The question has nothing to do with a project, so the repository is empty.
set -euo pipefail
git init -q -b main
git -c user.name=eval -c user.email=eval@example.com commit -q --allow-empty -m "empty"
