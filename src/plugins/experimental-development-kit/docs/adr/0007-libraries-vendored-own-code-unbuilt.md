# Libraries are bundled and committed; our own code is not built

The CLI needs libraries: `yaml` and `zod` for the settings, and more will come. Nobody runs an install inside a plugin, and the steps for a new machine have no `pnpm install`. So `pnpm vendor` bundles each library with esbuild into one file, `vendor/<library>.mjs`, and that file is committed. The version is in the `package.json` of agent-home, and a test fails when `vendor/` does not match it.

Our own `.ts` files stay as they are: Node runs them, and an edit works at once.

## Considered Options

- **Import from `node_modules`** - works only after `pnpm install`. On a machine where it was skipped, every skill and hook that calls `bdk` would stop.
- **Bundle the whole CLI into a committed `dist/`** - every edit would need a build and a commit of generated code.
- **Bundle in a release job**, as the old `bdk` does - the plugin is read in place from the repository, so there is no release to build for.
- **Copy a library file by hand** - enough for one library in one file, not for several.

## Consequences

- After a version change in `package.json`, run `pnpm vendor` and commit the result.
- The bundles are not minified, so a diff can be read. They have about 1 MB and add about 10 ms to a call (2026-12-25).
- The types come from `node_modules`, so `pnpm typecheck` needs an install, like all checks.
