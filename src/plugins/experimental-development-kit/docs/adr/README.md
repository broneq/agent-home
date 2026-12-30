# Architecture decisions of experimental-development-kit

One line per ADR. Read the ADR before changing what it covers. A decision can be changed: edit its ADR, or add a new one that replaces it. A new ADR gets a line here.

| ADR                                                       | Decision                                                                            |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [0001](0001-new-plugin-instead-of-evolving-bdk.md)        | A new plugin, built skill by skill, replaces `bdk` instead of evolving it           |
| [0002](0002-skill-word-limit.md)                          | A skill of this plugin has at most 1000 words in `SKILL.md`                         |
| [0003](0003-research-agents-without-bash.md)              | Research agents have no `Bash` and no `Write`; a hook saves their notes             |
| [0004](0004-cli-in-domains-with-facades.md)               | The CLI is TypeScript in domains that talk through facades                          |
| [0005](0005-three-reviews-and-a-judge.md)                 | Code review runs three independent reviews, and a judge checks them                 |
| [0006](0006-settings-read-only-through-the-cli.md)        | Settings live in `.bdk/config.yaml`, and only the CLI reads them                    |
| [0007](0007-libraries-vendored-own-code-unbuilt.md)       | Libraries are bundled and committed; our own code is not built                      |
| [0008](0008-one-bdk-directory-for-all-worktrees.md)       | All worktrees use the `.bdk/` directory of the main checkout                        |
| [0009](0009-triage-judges-each-issue-in-its-own-agent.md) | Triage judges each unblocked issue in its own agent and records the verdicts itself |
