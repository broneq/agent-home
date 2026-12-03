# Kits are plugins without content that list other plugins

A kit is a plugin in `src/kits/<kit>/` containing only a `plugin.json` with a `dependencies` field. Thematic kits (`kit-*`) list own and external plugins, and the global kit `home` lists the thematic kits. Adding a plugin on every machine is an edit of one file in this repo, and in stage 2 a project gets its chosen kits through the same mechanism.

## Considered Options

- **Flat plugin list in `settings.json`** - the list lives outside this repo and gives no named groups to assign to projects.
- **Own skills directly in a kit** - the kit name would become the prefix (`/kit-design:nanobanana`), and the kit would stop being a pure list.
- **Custom profile file and an install script** - a reimplementation of dependencies that Claude Code has natively.

## Consequences

- Verified on Claude Code 2.1.335: a plugin without content is valid, and dependencies work transitively (`home` -> `kit-*` -> plugin) with `claude plugin install home@agent-home`.
- Declaring `enabledPlugins: { "home@agent-home": true }` in `settings.json` alone does not install the dependencies: the plugin ends up with the status "failed to load". Dependencies are installed only by `claude plugin install`, which adds each of them to `enabledPlugins`.
- The name of an own plugin describes what its skills do (`media`); the name of a kit describes the kind of work it is enabled for (`kit-design`). They do not have to match.
- Removing a plugin from a kit does not uninstall it from the machine; `claude plugin uninstall --prune` does that.
