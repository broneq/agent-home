# agent-home

Source of truth for working with agents in Claude Code: own plugins, pinned external plugins, global instructions and the repo map. The repo is public; company entries of the repo map live outside it, in `~/.config/agent-home/`.

Terms: [`CONTEXT.md`](CONTEXT.md). Decisions: [`docs/adr/`](docs/adr/README.md). Scope and stages: [`docs/PRD.md`](docs/PRD.md).

## Layout

```
.claude-plugin/marketplace.json   marketplace and lockfile of external plugins
src/plugins/<plugin>/skills/      own plugins; the plugin is the skill prefix
src/plugins/<plugin>/agents/      subagents of an own plugin
src/kits/<kit>/                   kits: home (global) and kit-* (thematic)
src/global/                       global instructions (CLAUDE.md) and repo map (REPOS.md)
scripts/                          repo scripts; shared code in scripts/lib
docs/                             PRD, ADRs, tasks in other repos
```

Tests (`*.test.mjs`, `*.test.deno.mjs`) and evals (`evals/`) live next to the skill they cover. Cases for `claude plugin eval` are in `src/plugins/<plugin>/evals/`.

## Plugins and kits

| Kit           | Lists                                                                                                                                                                        |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `home`        | `kit-dev`, `kit-design`, `kit-content`: the global kit, installed on every machine                                                                                           |
| `kit-dev`     | `bdk-skill-kit`, `capitan`, `git-identity`, `mattpocock-skills`, `agent-skills`, `skill-creator`, `herdr`, `lavish`, `repos`, `experimental`, `experimental-development-kit` |
| `kit-design`  | `media`, `broniszewski-design`, `frontend-design`, `ui-ux-pro-max`                                                                                                           |
| `kit-content` | `linkedin-skills`, `last30days`                                                                                                                                              |

Own plugins: `repos` (`dispatch`, `add-repo`), `media` (`nanobanana`), `experimental`, `experimental-development-kit` (`explore`, `web-research`, `code-review`, `tracker`, `triage`, `setup`; successor to `bdk`, depends on `bdk-craft`; [why](src/plugins/experimental-development-kit/docs/adr/0001-new-plugin-instead-of-evolving-bdk.md)). Every other plugin is external, pinned in `marketplace.json` ([ADR 0002](docs/adr/0002-external-plugins-as-pinned-entries.md)). `bdk` is off: pinned, but listed in no kit.

## Machine

New machine (normally done by `dotfiles`, [ADR 0004](docs/adr/0004-boundary-with-dotfiles.md)):

```sh
git clone https://github.com/broneq/agent-home.git ~/projects/agent-home
ln -s ~/projects/agent-home/src/global/CLAUDE.md ~/.claude/CLAUDE.md
claude plugin marketplace add ~/projects/agent-home
claude plugin install home@agent-home
```

Day to day:

- **Edit an own skill**: the change is visible in the next session, uncommitted too. Own plugins are read in place from the repo (`claude plugin list --json` shows `readFromFolder`); the copy under `~/.claude/plugins/cache` only records the version.
- **Add a plugin**: an entry in `marketplace.json` (external: with `ref` and `sha`), its name in a kit, then `pnpm sync`.
- **Update external plugins**: `pnpm bump [--dry-run] [plugin...]` moves pins to the head of their refs and changes only `marketplace.json`; review the diff, commit, `pnpm sync`.
- **Bring a machine to the repo state** (after `git pull` too): `pnpm sync [--dry-run]`. It installs the global kit, reinstalls external plugins whose commit differs from the pin, installs plugins added to a kit and uninstalls plugins no kit lists. It never changes pins and respects `CLAUDE_CONFIG_DIR`.

## Tools

Required: Node >= 22.18, pnpm >= 12, shellcheck, Claude Code, Deno (the `nanobanana` skill and every `*.deno.mjs` script).

Every rule has one owner ([ADR 0006](docs/adr/0006-quality-tools-and-import-boundaries.md)); the rules with their rationale are in the configuration comments.

| Tool                     | Responsible for                                                  | Configuration             | Command                   |
| ------------------------ | ---------------------------------------------------------------- | ------------------------- | ------------------------- |
| Biome                    | Format and lint within a file (`*.mjs`, JSON, YAML, Markdown)    | `biome.jsonc`             | `pnpm check` / `pnpm fix` |
| dependency-cruiser       | Imports between files: skill, plugin, `scripts/lib`              | `.dependency-cruiser.mjs` | `pnpm deps`               |
| `skill-check`            | Shape and content of own skills (`bdk-skill-kit`, pinned commit) | `skill-check.config.mjs`  | `pnpm skill-check`        |
| `claude plugin validate` | Marketplace and plugin manifests                                 | -                         | `pnpm validate`           |
| shellcheck               | `*.sh` scripts                                                   | -                         | pre-commit                |
| `node --test`            | Tests of Node scripts (`*.test.mjs`)                             | -                         | `pnpm test`               |
| `deno test`              | Tests of Deno scripts (`*.test.deno.mjs`)                        | -                         | `pnpm test:deno`          |

Scripts in plugins:

- without dependencies: Node, `node:` modules only;
- the CLI of BDK: Node, with its libraries committed in `vendor/`; `pnpm vendor` regenerates them after a version change in `package.json`, and `config.schema.json` after a change of the settings;
- with a dependency: Deno, a `*.deno.mjs` file, `npm:package@exact-version` imports, the shebang `#!/usr/bin/env -S deno run --no-config` with minimal `--allow-*`.

`pnpm install` installs the dependencies and the pre-commit hook (lefthook). Pre-commit runs all of the above on changed files; warnings block the commit just like errors. `pnpm verify` runs every check on the whole repo.
