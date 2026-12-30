# Settings live in `.bdk/config.yaml`, and only the CLI reads them

The settings of a project are in one file, `.bdk/config.yaml`, committed to its repository and read from the main checkout ([ADR 0008](0008-one-bdk-directory-for-all-worktrees.md)). A skill never reads that file directly, except `setup`, which writes it: it gets a value from `bdk settings get <key>` in a `` !`command` `` block. The place, the format and the answer to a missing setting are then known in one place, and a skill sees only the value it needs.

One schema, `settings-schema.ts` in the `settings` domain, lists every setting. The CLI checks the file against it and names the place of a mistake, such as a misspelled status. The same schema gives `config.schema.json`, with which an editor completes and checks the file.

The CLI does not act on a value. The skill that asks explains it, and the model does the rest with the tool of that platform, such as `gh`. The schema does list the supported trackers, so that an editor offers them and a mistake is named; a test compares the list with the files of the `tracker` skill.

## Considered Options

- **The skill reads the file itself** - no code, but every skill would repeat the path, the format and the case of a missing file.
- **A command for each setting**, such as `bdk settings tracker` - every new setting would need its own command.
- **No schema** (the first version) - a new setting needed no code, but nobody noticed a misspelled name, and nothing said what the file may hold.
- **JSON** (the first version) - Node reads it without a library, but it has no comments and is harder to write by hand.
- **The name `settings.yaml`** - the old `bdk` plugin has left files with this name in the owner's projects.
- **An adapter in the CLI for each tracker** - a facade over tools that the model already knows, to be updated with every change of theirs.

## Consequences

- A new setting is an entry in the schema and a run of `pnpm vendor`.
- One mistake makes the whole file invalid, also for a skill that needs another setting. The same happens when the file has a setting newer than the plugin on that machine.
- The file holds no secrets and no content of issues or plans.
- A project that ignores the whole `.bdk/` directory needs an exception for this file. Without it the file is missing in a new clone.
