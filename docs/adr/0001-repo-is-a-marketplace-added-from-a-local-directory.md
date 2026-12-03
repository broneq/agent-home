# The repo is a Claude Code marketplace added from a local directory

Own skills live in plugins (`src/plugins/<plugin>/skills/<skill>/`), and the repo is a marketplace added on every machine from the path `~/projects/agent-home`. A plugin with a relative source in such a marketplace loads straight from the repo, with no copy in the cache, so a skill edit takes effect in a new session and `git pull` is the update. The plugin is the unit of enabling and provides the name prefix (`/media:nanobanana`), which removes name collisions with external plugins and prepares per-project installation.

## Considered Options

- **`~/.claude/skills` as a symlink to a directory in the repo** (previous project) - no prefixes, no per-project unit of enabling, one mechanism for skills and a separate one for plugins.
- **Marketplace with a GitHub source** - the plugin lands in the cache; every edit requires a commit, a push and an update.
- **One plugin with all skills** - a project cannot enable only part of it.

## Consequences

- Own plugins have no `version` field; the version is the state of the checkout.
- An unfinished skill edit is immediately visible in every project on that machine.
- A skill must physically live in its plugin's directory: symlinks pointing outside the plugin are skipped.
- The repo must live under the same path on every machine.
