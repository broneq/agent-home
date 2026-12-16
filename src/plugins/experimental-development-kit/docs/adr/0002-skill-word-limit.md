# A skill of this plugin has at most 1000 words in `SKILL.md`

Overgrown skills were one of the reasons for leaving `bdk` ([ADR 0001](0001-new-plugin-instead-of-evolving-bdk.md)), and a guideline without a check does not stop growth. `SKILL.md` of every skill in this plugin has at most 1000 words. `skill-check` owns the rule ([agent-home ADR 0006](../../../../../docs/adr/0006-quality-tools-and-import-boundaries.md)). An exception is an entry in the `skill-check.config.mjs` of agent-home with a comment giving the reason.

The number is a starting point and is meant to be changed when it gets in the way: edit the limit in the configuration and this ADR. It comes from sizes measured on 2026-12-16:

| Skills                                   | Words in `SKILL.md` |
| ---------------------------------------- | ------------------- |
| `bdk-craft`, with a measured effect      | 580-763             |
| `tdd` from `mattpocock-skills`           | 574                 |
| `create-plan`, `design` from `bdk` 2.7.0 | 2553, 2823          |
| `subagent-execute-plan` from `bdk` 2.7.0 | 7546                |

## Considered Options

- **The existing `line-limit` rule (500 lines)** - long paragraphs get around it: `design` from `bdk` 2.7.0 has 372 lines.
- **500 words** - rejects skills that work well, such as `tdd` from `mattpocock-skills`.
- **About 9200 words (500 lines of 120 characters)** - lets through every skill of `bdk` 2.7.0.
- **3000 words** - proposed as the default of `skill-check` for everyone; here it would still let through `design` and `create-plan`.

## Consequences

- `skill-check` has no word rule yet. Until `bdk-skill-kit` releases `word-limit` and agent-home enables it for this plugin, the limit is checked by hand.
- The rule counts `SKILL.md` only. Text moved to `references/` is outside the limit, so it can hide growth there.
