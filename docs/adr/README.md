# Architecture decisions

One line per ADR. Read the ADR before changing what it covers. A decision can be changed: edit its ADR, or add a new one that replaces it. A new ADR gets a line here.

| ADR                                                                | Decision                                                                                             |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| [0001](0001-repo-is-a-marketplace-added-from-a-local-directory.md) | The repo is a Claude Code marketplace added from a local directory                                   |
| [0002](0002-external-plugins-as-pinned-entries.md)                 | External plugins are pinned entries in our marketplace                                               |
| [0003](0003-kits-as-plugins-with-dependencies.md)                  | Kits are plugins without content that list other plugins                                             |
| [0004](0004-boundary-with-dotfiles.md)                             | `agent-home` holds the content and the plugin list, `dotfiles` only connects the repo to the machine |
| [0005](0005-bump-and-sync-as-separate-commands.md)                 | Bump and sync are separate commands over one pure plan function                                      |
| [0006](0006-quality-tools-and-import-boundaries.md)                | Biome lints the file, dependency-cruiser guards imports, and a skill is a closed folder              |
| [0007](0007-dispatch-routing.md)                                   | `dispatch` routes a cross-repo task to Capitan, to a new session, or stops                           |
| [0008](0008-new-plugin-instead-of-evolving-bdk.md)                 | A new plugin, built skill by skill, replaces `bdk` instead of evolving it                            |
| [0009](0009-skill-word-limit.md)                                   | An own skill has at most 1000 words in `SKILL.md`                                                    |
