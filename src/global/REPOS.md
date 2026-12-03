# Repo map

The owner's repositories, read on demand (never loaded in every session). One entry per repository; projects in subdirectories are described in their repository's entry. Only public repositories are listed here; all other entries live outside this repo, in `~/.config/agent-home/repos.local.md`, in the same format.

Entry format (the `add-repo` skill writes entries, `dispatch` reads them):

```md
## <name>

- path: <absolute path or ~/...>
- source: <git clone URL, or "none">

<One or two sentences: what the repository is and what work goes there.>
```

## agent-home

- path: ~/projects/agent-home
- source: https://github.com/broneq/agent-home.git

Claude Code marketplace and source of truth for working with agents: own plugins, pinned external plugins, kits, global instructions and this repo map.

## bdk

- path: ~/projects/bdk
- source: https://github.com/broneq/bdk.git

Claude Code plugin marketplace `bdk`: the `bdk` plugin (dev workflow skills, agents, hooks) and `bdk-skill-kit` (`skill-check`).

## capitan

- path: ~/projects/capitan
- source: git@github.com:broneq/capitan.git

Capitan: a skill that turns a Claude Code session into a coordinator delegating each task to its own worktree, Herdr workspace and agent.
