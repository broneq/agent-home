Tool: `gh`.

**Without `project` in the settings**, a status is a label. `done` is a closed issue without a status label.

**With `project`**, a status is an option of the `Status` field in that project, and status labels mean nothing.

- Each of the six statuses needs its option there.
- An open issue of this repository that is not in the project is `reported`. Add it to the project when you set its status.
- The project may also hold drafts, pull requests and issues of other repositories: skip them.
- `gh project item-list` returns 30 items unless `--limit` says more.
- `done` is the option and a closed issue.

Write access: `gh api repos/<owner>/<repo>/collaborators/<login>/permission` answers `admin` or `write`. `authorAssociation` does not settle it: a collaborator may only read.

Blocked by: `gh api repos/<owner>/<repo>/issues/<n>/dependencies/blocked_by` lists the blockers with their state; `.../dependencies/blocking` lists the issues that `<n>` blocks. To add one, `gh api -X POST .../issues/<n>/dependencies/blocked_by -F issue_id=<id>`, where `<id>` is the blocker's `id` from `gh api repos/<owner>/<repo>/issues/<blocker>`, not its number.
