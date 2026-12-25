# The CLI is TypeScript in domains that talk through facades

The `bdk` command grows with the skills, and agents write most of it while seeing only the files they open. Its code in `src/` has three levels, so that each file has one obvious place:

- **Domain** (`domains/<domain>/`) - an area with its own contract. Three exist: `note` keeps the notes of a task, `hooks` answers the events of Claude Code and calls `note`, and `settings` reads the settings of the project. The dependency goes one way, so `note` does not know who records a note.
- **Slice** (`slices/<slice>/`) - one concept of the domain with all its layers: `commands/`, `use-cases/`, `model/` (pure), `store/` and `render/`. A slice is never a single operation: a new operation is a use case in the slice of its concept. A directory appears with its first file.
- **Use case** (`use-cases/`) - one operation, named in the language of the business: `record-note`, not `write-file`.

Outside a domain only its `facade.ts` may be imported, also by `main.ts`. A **facade** is a contract with its own types and its own definition, never a list of re-exports: a re-export lets the types of the inside out, and a change inside then reaches the other domains.

- **`shared/`** holds the operating system (files, repository, stdin) and the frame of the CLI. Only `shared/` imports `node:fs` and the like. Code that two domains need stays in two copies until a third needs it.
- **`main.ts`** puts the command together from the facades.
- **No build step:** Node runs the `.ts` files as they are. The plugin loads in place from this repo, so a bundle would have to be committed or rebuilt after each edit. One call takes about 0.09 s (2026-12-17).
- **Enforcement:** dependency-cruiser holds the boundaries, oxlint the rules inside a file, `tsc` the types, Biome the format ([agent-home ADR 0006](../../../../../docs/adr/0006-quality-tools-and-import-boundaries.md)).

The layers come from [bdk ADR-0009](https://github.com/broneq/bdk/blob/main/docs/adr/0009-cli-vertical-slices.md), where a slice is the top level and the pure layer is called `domain/`; here a domain is the level above slices, and the pure layer is `model/`. Domains with facades come from another project of the owner.

## Considered Options

- **A slice for each operation** (`save-report`, `list-notes`) - splits one concept over directories that then need a shared model beside them.
- **Facades made of re-exports** - shorter, but not a contract.
- **Plain `.mjs` files in one directory** - the first version, replaced the same day: no types, and nothing keeps hooks and notes apart once there are more of them.
- **The full anatomy of bdk ADR-0009** - its own list of drawbacks names the cost for small commands.
- **Boundaries in the linter** - `eslint-plugin-boundaries` would need the JS plugins of oxlint, which are in alpha, and dependency-cruiser already owns imports here.

## Consequences

- A facade repeats some types of the inside on purpose.
- Libraries come from `vendor/` ([ADR 0007](0007-libraries-vendored-own-code-unbuilt.md)).
- Only syntax that Node can erase is allowed: no `enum`, no parameter properties.
- TypeScript stays below 7: dependency-cruiser 18.9.0 cannot load 7.0 and then skips every `.ts` file without an error.
