Tool: `fj`.

Status: a label. `done` is a closed issue without a status label. Forgejo has projects, but no API for them.

`fj issue search` does not print labels. The issues without a status are all open ones minus those found with `--labels` for each status.

Write access: `fj` cannot read it. Only the account from `fj whoami` counts as having it, unless the user names others.

Blocked by: `fj issue depend list <n>` lists the blockers with their state, `fj issue depend add <n> <blocker>` adds one. `fj issue block list <n>` lists the issues that `<n>` blocks. The repository has to allow dependencies (`internal_tracker.enable_issue_dependencies`).
