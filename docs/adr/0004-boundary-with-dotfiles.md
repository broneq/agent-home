# `agent-home` holds the content and the plugin list, `dotfiles` only connects the repo to the machine

`dotfiles` does three things on a machine: it clones this repo to `~/projects/agent-home`, creates the symlink `~/.claude/CLAUDE.md` to `src/global/CLAUDE.md`, and adds the marketplace and installs one plugin: `claude plugin install home@agent-home`. Everything else (which plugins, in which versions, in which kits, the content of the global instructions and of the repo map) is in this repo. As a result a tooling change never requires editing two repos.

## Considered Options

- **Plugin list in a `settings.json` managed by `dotfiles`** (so far) - two repos to edit, no version pinning.
- **Only the entry `enabledPlugins: { "home@agent-home": true }` instead of the command** - does not install the kit's dependencies (ADR 0003).
- **Global instructions injected by a `SessionStart` hook from a plugin** - a plugin does not ship `CLAUDE.md`, and a hook mixes the owner's instructions with tool output; the symlink is the native mechanism.
- **Custom install script in `agent-home`** - unnecessary as long as two native commands are enough.

## Consequences

- `dotfiles` calls `claude plugin install`, which its existing rule forbade; the rule is narrowed to this one plugin.
- `settings.json` still belongs to `dotfiles` (model, permissions, tool hooks); Claude Code itself adds the `enabledPlugins` entries there during installation.
- The path `~/projects/agent-home` is fixed on every machine: the marketplace, the symlink and the reference to the repo map in the global instructions depend on it.
