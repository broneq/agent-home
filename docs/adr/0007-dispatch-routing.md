# `dispatch` routes a cross-repo task to Capitan, to a new session, or stops

`dispatch` is a thin router: it never creates a worktree and never starts Capitan. It looks at the Claude sessions in the target repo (`herdr agent list`, `cwd` in the repo or one of its worktrees). If a Capitan runs there (recognized by Herdr pane metadata, not by name, because a repo can have several sessions), the task goes to it through `herdr agent prompt` as a plain message: a running Capitan opens every task given in a user message, while `/capitan` would run its Start again. If no session runs there, `dispatch` starts a plain session in a new tab of the repo's Herdr workspace, in the main checkout. If any other session runs there (even an idle one), it stops and tells the user to look. This way we do not duplicate Capitan's worktree lifecycle and never put two agents in one checkout.

Moved from the previous project (its ADR 0002).

## Considered Options

- **Own worktrees in `dispatch` (`herdr worktree create` + copying `.worktreeinclude`)** - a second, parallel worktree system; Capitan explicitly forbids `herdr worktree create` (it skips Worktrunk hooks and leaves branches behind), so such worktrees would be orphans to it.
- **Always through Capitan (start it when missing)** - did not work in any repo at the time (no `wt`, `.worktreeinclude`, `.config/wt.toml`), five repos had no remote and Capitan runs `git fetch origin` for every task; plus the cost of a second session and a preflight for a one-off task.
- **Mode declared per repo in the repo map (`capitan` | `direct`)** - configuration that drifts; the presence of a session in Herdr is a fact that does not need declaring.
- **Sending to an existing session** - mixes the task with someone else's thread and risks two agents colliding in one checkout.
- **`SendMessage` instead of `herdr agent prompt`** - Capitan treats messages from sessions as information, not as a command; in `bypassPermissions` they wait for acceptance.
- **Fallback outside Herdr (`claude --bg`) and a tracker mode** - a second path to maintain without real use.

## Consequences

- Capitan marks its pane with the Herdr tokens `role=capitan` and `session=<session id>` (a stale mark from a closed Capitan does not count) and sends `finished` to the session from the line `Origin: <repo>, session <name>, Herdr pane <pane>` - changes in the `capitan` repo.
- Repos where work often runs in parallel can use `dispatch` only once a Capitan runs in them; otherwise `dispatch` stops.
- The repo map is read from the fixed path `~/projects/agent-home/src/global/REPOS.md` (ADR 0004), not from a path relative to the skill, so the skill keeps working after being copied into a project (stage 2).
