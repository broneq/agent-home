# Biome lints the file, dependency-cruiser guards imports, and a skill is a closed folder

Every quality rule has one owner. **Biome** is the only formatter, and the linter of every file except the TypeScript of BDK (`src/plugins/experimental-development-kit/src/`). There **oxlint** is the linter, because it has the rules that need types, and `tsc` checks the types. **dependency-cruiser** holds every rule about imports between files. `skill-check` checks the shape and content of a skill, `claude plugin validate` the marketplace and manifests, shellcheck the `*.sh` files. Every enabled rule blocks the commit: in Biome all of them have the `error` level and `--error-on-warnings` is always on. The rule lists with their rationale live in the comments of `biome.jsonc`, `.oxlintrc.json` and `.dependency-cruiser.mjs`, not in this document.

The import boundaries follow from how a plugin reaches a machine (ADR 0001) and a project (R2.5):

- A skill imports only from its own folder, and a plugin only from its own directory. There is no code shared between skills.
- A Node script in a plugin uses only `node:` modules. Claude Code loads a plugin with a relative source straight from the repo and installs nothing in it. BDK also imports its own `vendor/`, where `pnpm vendor` puts the libraries ([its ADR 0007](../../src/plugins/experimental-development-kit/docs/adr/0007-libraries-vendored-own-code-unbuilt.md)).
- A plugin script that needs a library is a Deno script: a `*.deno.mjs` file, `npm:package@exact-version` imports, a `deno run --no-config` shebang with minimal `--allow-*`. The dependency is recorded in the file itself, so it needs no installation and survives copying the skill. Tests of such scripts are `*.test.deno.mjs`.
- Repo scripts (`scripts/`) do not import from `src/` and vice versa. They take dependencies from `package.json`.
- Code shared by repo scripts lives in `scripts/lib`. Lib does not import its consumers, and a file in lib must have at least two consumers outside lib.

## Considered Options

- **oxlint as the linter of the whole repo, Biome only as the formatter** (the plan from the PRD) - rejected for the small `.mjs` scripts, which have no types to check. BDK got TypeScript on 2026-12-17 and oxlint with it; Biome does not lint those files, so no rule has two owners.
- **ESLint with typescript-eslint for BDK** - the same rules, slower; its boundary plugin is not needed, because dependency-cruiser owns imports.
- **`src/lib` with code shared between skills** - an import reaching outside the skill folder works only when loading from the repo; after copying the skill into a project (stage 2) it stops working. It would require bundling.
- **Node with `npm install` in a `SessionStart` hook into `${CLAUDE_PLUGIN_DATA}`** (the pattern from the Claude Code documentation) - the variables do not exist in the environment of Bash commands, the script would have to locate `node_modules` itself, and the skill stops being a self-contained folder.
- **Bun with auto-install** - verified on Bun 1.4.2: inside a repo with `node_modules` auto-install is disabled, and when forced (`--install=force`) it does not accept a version in the import.
- **Python with `uv run` as the path for scripts with dependencies** - works just as well as Deno, but introduces a second language for every further script with a library.

## Consequences

- Verified on Deno 2.9.7: without `--no-config`, Deno run inside the repo looks for the package in the repo's `node_modules` and fails; with `--no-config` it works and leaves no `deno.lock`.
- A Deno script has no lockfile: the package version from the import is pinned, transitive dependencies are not.
- `deno` joins the tools required on a machine, but only for skills that have a `*.deno.mjs` script.
- `remove_watermark.py` (OpenCV) is rewritten as a Deno script when it is moved in stage 1. If the OpenCV port does not give the same result, it stays in Python as the only exception, and ruff becomes the owner of `*.py`.
- dependency-cruiser sees only JS imports. A reference outside the skill folder written in `SKILL.md`, `*.sh` or `*.py` is not detected by it.
- The rule "the plan function does not import I/O modules" (ADR 0005) is created together with the first plan function (R1.6), because only then will we settle the file name convention.
- The `noFloatingPromises` rule comes from Biome's `nursery` group and may change behavior on a Biome bump.
