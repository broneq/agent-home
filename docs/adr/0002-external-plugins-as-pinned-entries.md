# External plugins are pinned entries in our marketplace

Every third-party plugin and every third-party loose skill is an entry in `.claude-plugin/marketplace.json` with a `github` / `git-subdir` source, a tracked `ref` and an exact `sha`. `marketplace.json` is the lockfile: nothing external changes without a diff in this repo, and a machine knows only one marketplace. A repo without `plugin.json` (e.g. a bare `skills/` directory) becomes a plugin through the `skills` field in the entry, so we vendor nothing.

## Considered Options

- **Vendoring skills in the repo with `skills-lock.json`** (previous project) - works only for skills, not for plugins with hooks or MCP; requires a license review in a public repo.
- **Third-party marketplaces declared in `settings.json`** (so far in `dotfiles`) - no version pinning, the list is scattered across six marketplaces.
- **Dependencies between marketplaces** - requires an allowlist, a declaration of every marketplace and `<plugin>--v<version>` tags in third-party repos.

## Consequences

- An entry copies metadata from the third-party marketplace (the path, sometimes the skill list); when the upstream layout changes, the entry has to be fixed by hand.
- Verified on Claude Code 2.1.335: `claude plugin update` detects a change only when the version in the third-party `plugin.json` changed. A change of the `sha` alone at the same version requires `uninstall` + `install`. The update command in this repo must compare `gitCommitSha` from `installed_plugins.json` with the pin instead of relying on the version.
- npm dependencies of an external plugin with a pnpm or yarn lockfile are not installed by Claude Code.
