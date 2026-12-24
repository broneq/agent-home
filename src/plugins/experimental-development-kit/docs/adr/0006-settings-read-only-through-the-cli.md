# Settings live in `.bdk/config.json`, and only the CLI reads them

The settings of a project are in one file, `.bdk/config.json`, committed to its repository. A skill never opens that file: it gets a value from `bdk settings get <key>` in a `` !`command` `` block. The place, the format and the answer to a missing setting are then known in one place, and a skill sees only the value it needs.

The CLI does not know what a value means and does not act on it. The skill that asks explains the value and its defaults. For an issue tracker the model does the rest with the tool of that platform, such as `gh`.

## Considered Options

- **The skill reads the file itself** (`cat .bdk/config.json`) - no code, but every skill would repeat the path, the format and the case of a missing file.
- **A command for each setting**, such as `bdk settings tracker` - it can add defaults and find a misspelled name, but every new setting would need code.
- **`settings.json` or `settings.yaml`** - the old `bdk` plugin has left files with these names in the owner's projects.
- **YAML** - the CLI uses `node:` modules only, and Node has no YAML parser.
- **An adapter in the CLI for each tracker** - a facade over tools that the model already knows, to be updated with every change of theirs.

## Consequences

- A new setting needs no code. A misspelled name inside a value is not reported.
- The file holds no secrets and no content of issues or plans.
- A project that ignores the whole `.bdk/` directory needs an exception for this file. Without it the file is missing in new worktrees.
