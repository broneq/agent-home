---

name: create-javascript-repository
description: Creates a JavaScript or TypeScript repository with pnpm, Biome, dependency-cruiser, lefthook and node --test, asking only the choices that depend on where it runs. Use when starting a new JS/TS repo or project from scratch.
---

# Create a JavaScript repository

The repository is built from the **rules** below, not copied from a template: write each config file for this repository, with a comment giving the reason for every setting that differs from the tool's default.

## Steps

1. **Interview.** Ask the open choices (below) in one round, each with a recommended option. Done when every open choice has an answer.
2. **Scaffold.** `git init` if there is no repository, then write `package.json`, `pnpm-workspace.yaml`, `.gitignore`, the tool configs, `AGENTS.md` and `CLAUDE.md` so that every rule holds. Add dev dependencies with `pnpm add -D -E <pkg>` so the latest version is pinned exactly.
3. **Probe.** Write a throwaway file that breaks each rule you added on top of a preset (Biome rules, dependency-cruiser rules), run the checks, confirm each rule reports an error, then delete the file.
4. **Verify.** Done when all of these hold:
   - `pnpm install` installs the pre-commit hook (`.git/hooks/pre-commit` exists);
   - `pnpm verify` passes;
   - `npm install` fails on the `devEngines` check;
   - the CI config, if chosen, runs `pnpm install --frozen-lockfile` and `pnpm verify`.
5. **Report** the open choices taken and offer the first commit.

## Open choices

Ask these; they depend on the environment, not on taste.

- **Language**: JavaScript (ESM `.mjs`) or TypeScript.
- **Kind**: application or CLI (`"private": true`), or a library published to a registry (`exports`, `files`, no `private`).
- **Layout**: single package, or a pnpm workspace with `packages/*`.
- **CI**: GitHub Actions, GitLab CI, or none.

Anything outside this list is fixed by the rules. When the user's request already answers a choice, take that answer without asking.

## Rules

### One owner per rule

Every check has exactly one tool that owns it. Biome owns everything judged within one file; dependency-cruiser owns imports between files; the type checker owns types. A rule's reason lives as a comment next to it in the tool's config, so there is no separate standards document to drift.

### Package manager

- pnpm only. `packageManager` pins the exact pnpm version (`pnpm --version`), and `devEngines.packageManager` with `"name": "pnpm"` and `"onFail": "error"` makes npm and yarn fail.
- The same check blocks `npx` inside the repository: use `pnpm dlx` and `pnpm exec`.
- `"type": "module"` and `engines.node` set to the Node version the repository needs.
- Dev dependencies are pinned exactly (no `^` or `~`); the lockfile is committed.

### Pre-commit

- lefthook, installed as a dev dependency, never system-wide. `"prepare": "lefthook install"` installs the hook on `pnpm install`; its own postinstall is redundant, so `pnpm-workspace.yaml` sets `allowBuilds: { lefthook: false }`.
- One `pre-commit` command per check, each with a `glob`, `parallel: true`. Biome runs on `{staged_files}` with `--no-errors-on-unmatched`; checks that need the whole graph (dependency-cruiser, type checker, tests) run in full.

### Biome

- The only formatter and linter, configured in `biome.jsonc` so rules carry comments.
- `"preset": "recommended"` as the base (the current form; `"recommended": true` is the old one, `biome migrate` converts it).
- Every diagnostic blocks: every invocation passes `--error-on-warnings`, and each enabled rule is set to `"error"` explicitly. Recommended rules whose default level is `info` are not covered by `--error-on-warnings`, so list them and raise them to `"error"` (`biome rage --linter` shows what is enabled).
- `vcs.useIgnoreFile: true` and `files.ignoreUnknown: true`.
- Groups that do not apply to the code are turned off with a comment (for example `a11y` without HTML or JSX).

### dependency-cruiser

- Configured in `.dependency-cruiser.mjs`, every rule with `severity: "error"` and a `comment` stating why.
- Base rules in every repository: `no-circular`, `no-orphans`, `not-to-test` (nothing imports a test), `not-to-unresolvable`. With pnpm, the last one also catches a package missing from `package.json`, because pnpm links only declared packages.
- Boundary rules (which directory may import which) are added when the structure they guard exists, never in advance.
- Regular expressions stay simple: dependency-cruiser rejects ones it judges unsafe.

### TypeScript

Only when chosen. `tsc --noEmit` is the type checker, with `strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly` and `allowImportingTsExtensions`, so Node runs the `.ts` files directly without a build step for scripts and tests.

### Tests

- `node --test` with a quoted glob, so the shell passes it to Node unexpanded: `node --test "src/**/*.test.mjs"`.
- Tests sit next to the file they cover; assertions come from `node:assert/strict`.

### Scripts

`package.json` exposes at least `check` (Biome), `fix` (Biome with `--write`), `deps` (dependency-cruiser), `test`, `typecheck` when TypeScript, and `verify`, which runs every check in sequence. `verify` is the one command CI and agents run.

### Agent instructions

- `AGENTS.md` holds what an agent cannot learn by looking: navigation pointers and unwritten conventions. Commands and layout live in `package.json` and `README.md`.
- `CLAUDE.md` contains only `@AGENTS.md`.
- A glossary and ADRs are created when the first term or decision appears, not as empty files.
