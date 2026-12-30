Tool: `gh`.

**Without `project` in the settings**, a status is a label. `done` is a closed issue without a status label.

**With `project`**, a status is an option of the `Status` field in that project, and status labels mean nothing.

- Each of the six statuses needs its option there.
- An open issue of this repository that is not in the project is `reported`. Add it to the project when you set its status.
- The project may also hold drafts, pull requests and issues of other repositories: skip them.
- `gh project item-list` returns 30 items unless `--limit` says more.
- `done` is the option and a closed issue.

Write access: `gh api repos/<owner>/<repo>/collaborators/<login>/permission` answers `admin` or `write`. `authorAssociation` does not settle it: a collaborator may only read.
