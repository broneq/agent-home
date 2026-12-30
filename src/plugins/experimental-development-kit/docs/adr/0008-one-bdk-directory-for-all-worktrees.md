# All worktrees use the `.bdk/` directory of the main checkout

Triage explores an issue in one checkout, and an agent implements it later in a worktree of its own. Notes kept in the worktree would be invisible there and would disappear with it. The CLI therefore resolves `.bdk/` to the main checkout from every worktree, for the notes and for `config.yaml` alike.

`bdk note list` still prints the current worktree as `root`, because that is the code to read. Where the notes are is a separate line, `notes`.

## Considered Options

- **A symlink made by the `setup` skill** - setup runs once and worktrees are created later, by several tools. Git also creates a real `.bdk/` in each of them, because `config.yaml` is committed.
- **Only the notes shared, settings from the current worktree** - a change of settings could be tried on a branch, but `.bdk/` would then mean two directories.

## Consequences

- Settings changed on a branch work only when the main checkout has them.
- Two worktrees that work on the same task see each other's notes.
- A worktree of a bare repository has no main checkout, so it keeps its own `.bdk/`.
- Notes stay on one machine. Whatever another machine needs has to be on the issue.
- The reports of `code-review` stay in the worktree: they are about the change in it.
