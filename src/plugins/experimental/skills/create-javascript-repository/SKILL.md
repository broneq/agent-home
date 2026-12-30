---

name: create-javascript-repository
description: Creates a JavaScript or TypeScript repository through an interview, with domain boundaries, rules for agents and an ADR, or updates a repository it created. Use when starting a new JS/TS project, or to bring such a repo up to the current standard.
disable-model-invocation: true
---

# Create a JavaScript repository

You are a wizard: projects differ, so the interview decides what the repository gets. The boundary tooling is **copied** from [the template](references/template/), because its patterns are tested. Every other file is **written** for this repository.

If the repository already has an `architecture.mjs`, follow [update.md](references/update.md) instead of the steps below.

## Steps

1. **Interview** with [wizard.md](references/wizard.md). Done when the user has approved the summary: the directory tree, `architecture.mjs` and the stack.
2. **Scaffold.** `git init` if there is no repository, then:
   - copy the files of the template, listed below, and write `architecture.mjs` from the interview;
   - write the other files so that every rule below holds. Read [architecture.md](references/architecture.md) for the layout, and [stacks.md](references/stacks.md) when there is a frontend or a server;
   - add dev dependencies with `pnpm add -D -E <pkg>@<full version>`: `-E` keeps the `^` or `~` of a range such as `@24`;
   - create a domain folder only together with its first real file.
3. **Rules for agents.** Copy the block from [agent-rules.md](references/agent-rules.md) into `AGENTS.md`. `CLAUDE.md` contains only `@AGENTS.md`.
4. **ADR.** Record the decisions of the interview with [adr.md](references/adr.md).
5. **Verify.** Done when all of these hold:
   - `.git/hooks/pre-commit` exists. An install with nothing to do skips `prepare`, so run `pnpm run prepare` once;
   - `pnpm verify` passes, and `pnpm exec vitest run tooling --reporter=verbose` lists the canaries;
   - `npm install` fails on the `devEngines` check;
   - with a framework, its production build passes;
   - the CI config, if chosen, runs `pnpm install --frozen-lockfile` and `pnpm verify`.
6. **Report** the choices taken, then offer the first commit.

## Template

| File                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Purpose                                   | In the project                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------- |
| [architecture.mjs](references/template/architecture.mjs)                                                                                                                                                                                                                                                                                                                                                                                             | Units, domains, dependencies, data owners | Replace the example with the interview |
| [eslint.config.mjs](references/template/eslint.config.mjs)                                                                                                                                                                                                                                                                                                                                                                                           | Joins the presets, boundaries and limits  | Add the blocks of the stack            |
| [quality.mjs](references/template/tooling/quality.mjs)                                                                                                                                                                                                                                                                                                                                                                                               | Size and complexity limits, vague words   | Limits from the interview              |
| [testing.mjs](references/template/tooling/testing.mjs)                                                                                                                                                                                                                                                                                                                                                                                               | Rules for tests: doubles, Page Objects    | Unchanged                              |
| [places.mjs](references/template/tooling/boundaries/places.mjs)                                                                                                                                                                                                                                                                                                                                                                                      | Layers and allowed paths                  | Unchanged                              |
| [eslint.mjs](references/template/tooling/boundaries/eslint.mjs), [dependency-cruiser.mjs](references/template/tooling/boundaries/dependency-cruiser.mjs)                                                                                                                                                                                                                                                                                             | The rules made from `architecture.mjs`    | Unchanged                              |
| [canaries.mjs](references/template/tooling/boundaries/canaries.mjs), [architecture.spec.mjs](references/template/tooling/boundaries/architecture.spec.mjs)                                                                                                                                                                                                                                                                                           | A planted violation for each rule         | Add a canary with each new rule        |
| [plugin.mjs](references/template/tooling/rules/plugin.mjs) with [facade-contract](references/template/tooling/rules/facade-contract.mjs), [use-case-file](references/template/tooling/rules/use-case-file.mjs), [precise-name](references/template/tooling/rules/precise-name.mjs), [comment-needs-reason](references/template/tooling/rules/comment-needs-reason.mjs), [max-class-methods](references/template/tooling/rules/max-class-methods.mjs) | Local ESLint rules                        | Unchanged                              |

Write `.dependency-cruiser.mjs` in the root:

```js
import { ARCHITECTURE } from "./architecture.mjs";
import { dependencyCruiserConfig } from "./tooling/boundaries/dependency-cruiser.mjs";

export default dependencyCruiserConfig(ARCHITECTURE);
```

Dev dependencies of the template: `eslint`, `@eslint/js`, `globals`, `typescript`, `typescript-eslint`, `@typescript-eslint/utils`, `eslint-plugin-boundaries`, `eslint-import-resolver-typescript`, `eslint-plugin-sonarjs`, `dependency-cruiser`, `vitest`.

## Rules

### One owner per rule

ESLint owns everything judged within one file and each single import. dependency-cruiser owns the whole import graph. The type checker owns types. Biome owns the format, with its linter off. The reason for a setting that differs from a default is a comment next to it.

### Package manager

- pnpm only. `packageManager` pins the exact version, and `devEngines.packageManager` with `"name": "pnpm"` and `"onFail": "error"` makes npm and yarn fail. The same check blocks `npx`: use `pnpm dlx` and `pnpm exec`.
- `"type": "module"`, `engines.node` set to the current LTS major with `@types/node` of the same major, and a committed lockfile.
- `pnpm-workspace.yaml` sets `allowBuilds` for each package with an install script: `lefthook: false` (the `prepare` script installs the hook), `unrs-resolver: true`.
- A dependency used by two units goes to `catalog:`.

### TypeScript

- The default language. Pin the newest version inside the peer range of `typescript-eslint` (`pnpm view typescript-eslint peerDependencies`), which is behind the newest TypeScript.
- `strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, `allowImportingTsExtensions`, `noEmit`. Node runs the `.ts` files with no build step.
- One `tsconfig.base.json` holds the flags. Each unit has a `tsconfig.json` that sets only what its runtime needs.
- In a JavaScript repository, remove the typed block and its import from `eslint.config.mjs`, and the `typecheck` script. The TypeScript packages stay, because the canaries use them. `local/facade-contract` needs types, so there the facade rule is only an instruction for agents: say so in the ADR.

### Biome

`biome.jsonc` with `linter.enabled: false`, two spaces, `lineWidth: 100`, `vcs.useIgnoreFile: true` and `files.ignoreUnknown: true`. `.gitignore` therefore lists each build output.

### Tests

Vitest everywhere. Tests sit next to the file they cover, as `*.test.*`; shared test code goes to a `testing/` folder. Read [testing.md](references/testing.md) before writing the first test: levels, builders, Page Objects and fakes.

### Pre-commit

lefthook as a dev dependency, installed by `"prepare": "lefthook install"`. One command per check, each with a `glob`, `parallel: true`. Biome (`--no-errors-on-unmatched`) and ESLint (`--max-warnings 0 --no-warn-ignored`) run on `{staged_files}`; dependency-cruiser, the type checker and the tests run in full.

### Scripts

`check` (Biome), `fix` (Biome with `--write`), `lint` (ESLint with `--max-warnings 0`), `typecheck` (`tsc --noEmit` in each unit, `pnpm -r exec` in a workspace), `deps` (`depcruise .`), `test` (`vitest run`), and `verify`, which runs them all. CI and agents run `verify`.
