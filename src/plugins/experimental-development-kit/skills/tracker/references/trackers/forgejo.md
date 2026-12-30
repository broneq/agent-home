Tool: `fj`.

Status: a label. `done` is a closed issue without a status label. Forgejo has projects, but no API for them.

`fj issue search` does not print labels. The issues without a status are all open ones minus those found with `--labels` for each status.

Write access: `fj` cannot read it. Only the account from `fj whoami` counts as having it, unless the user names others.
