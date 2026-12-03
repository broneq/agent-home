# agent-home

Source of truth for working with agents in Claude Code: own plugins, pinned external plugins, global instructions and the repo map. The repo is public; company entries of the repo map live outside it, in `~/.config/agent-home/`.

Terms: [`CONTEXT.md`](CONTEXT.md). Decisions: [`docs/adr/`](docs/adr/). Scope and stages: [`docs/PRD.md`](docs/PRD.md).

## Layout

```
.claude-plugin/marketplace.json   marketplace and lockfile of external plugins
src/plugins/<plugin>/skills/      own plugins; the plugin is the skill prefix
src/kits/<kit>/                   kits: home (global) and kit-* (thematic)
src/global/                       global instructions (CLAUDE.md) and repo map (REPOS.md)
scripts/                          repo scripts; shared code in scripts/lib
docs/                             PRD, ADRs, tasks in other repos
```

Tests (`*.test.mjs`, `*.test.deno.mjs`) and evals (`evals/`) live next to the skill they cover.

## Tools

Required: Node >= 22.18, pnpm >= 12, shellcheck, Claude Code. Deno only for skills with a `*.deno.mjs` script.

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
- with a dependency: Deno, a `*.deno.mjs` file, `npm:package@exact-version` imports, the shebang `#!/usr/bin/env -S deno run --no-config` with minimal `--allow-*`.

`pnpm install` installs the dependencies and the pre-commit hook (lefthook). Pre-commit runs all of the above on changed files; warnings block the commit just like errors. `pnpm verify` runs every check on the whole repo.
