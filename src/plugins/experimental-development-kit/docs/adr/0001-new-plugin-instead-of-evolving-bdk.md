# A new plugin, built skill by skill, replaces `bdk` instead of evolving it

`bdk` grew past its use. Version 2.7.0, the last one the owner worked with, did the job but was slow, and its instructions were written for older models; its `subagent-execute-plan` skill alone has about 7500 words. Versions 3 and 4 went their own way, to over 40 skills and 14 agents in 4.0.0. The successor is `experimental-development-kit`, an own plugin in this repo, started empty. It grows one skill at a time: helper skills first, then stage skills started by hand, and only then an automatic cycle. When the set proves itself, it replaces the `bdk` plugin.

Nothing moves from `bdk` by default: a skill is added when its absence hurts in real work and no external skill covers it. `bdk-craft`, whose skills have measured effects, is a dependency and is not copied. `bdk-skill-kit` and `git-identity` stay.

## Considered Options

- **Slimming down `bdk` 4.0.0** - its skills depend on each other, on run files and on the CLI, so one skill cannot be tried alone.
- **Going back to `bdk` 2.7.0** - familiar, but slow, and every instruction would have to be checked against current models anyway.
- **A laboratory that feeds proven skills back to `bdk`** - ties the experiments to the architecture we are leaving.

## Consequences

- `bdk` stays pinned but is in no kit. Until the successor is complete, the development cycle relies on external plugins.
- An own plugin loads in place from the repo ([agent-home ADR 0001](../../../../../docs/adr/0001-repo-is-a-marketplace-added-from-a-local-directory.md)), so a skill edit takes effect in the next session, without a release.
- `experimental-development-kit` is the first own plugin with content that has a dependency. `pnpm sync` already follows dependencies of any plugin with a source in this repo.
