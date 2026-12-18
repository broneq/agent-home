# Roadmap

1. **Helper skills and agents**, one at a time.
2. **Stage skills**, started by hand, one at a time.
3. **An automatic cycle** that connects the stage skills that proved themselves.
4. **Replacing `bdk`**, when the set covers the owner's daily work.

## Explorer: on trial

The `explore` skill and the `explorer` agent are written and evaluated (`evals/`). The owner decides whether they stay, after using them on real tasks.

Left out on purpose; add one only when its absence hurts:

- **Detecting that the code changed after a note was written.** A note is stale only when its topic was explored again. Notes serve one task, mostly before its code changes.
- **Splitting a request into topics.** One call is one topic and one agent, so the caller stays in control.
- **Running the application**, for example to see a screen. The agent only reads code.

To watch: the model choosing the built-in `Explore` agent instead of the skill.

## Web research: on trial

The `web-research` skill and the `web-researcher` agent share the notes of a task with `explore`. The owner decides whether they stay, after using them on real tasks.

Left out on purpose; add one only when its absence hurts:

- **Separate skills or agents for documentation and for choices.** One agent picks the sources by the kind of question. Split it when evals show one kind is weak.
- **A library of notes shared between tasks.** It would need rules for versions and age.
- **Context7.** Add it when the built-in tools fail to find the documentation of the right version.
- **`/deep-research`.** The skill never starts it.
- **A hook on the agent's tools** ([ADR 0003](docs/adr/0003-research-agents-without-bash.md)).

To watch: the model choosing `mattpocock-skills:research` instead of the skill.

## Code review: on trial

The `code-review` skill and its agents `reviewer` and `review-judge` are written and compared with other reviews on three real pull requests ([ADR 0005](docs/adr/0005-three-reviews-and-a-judge.md)). The owner decides whether they stay, after using them on real tasks.

Left out on purpose; add one only when its absence hurts:

- **Fixing what was found, and a second round after the fix.** The result is a report.
- **Comments on a GitHub pull request.** A separate skill, later.
- **Lint, types and the test suite.** A separate skill that runs before the review.
- **A checklist of rules.** The first version had one; it cost tokens and found little.

To watch: changes above 4,000 lines, findings that the judge drops although they are right, and whether `reviewer` still adds something that the other two reviews miss.

## The plan skill

Settled on 2026-12-17, before the skill exists:

- It starts every `explore` and `web-research` in one message and begins to write when all have reported. It starts a second round only for a question that the results opened.
- It works from the full notes that the agents return and does not read the files again.
- The plan holds the facts needed to carry it out and links to the notes for the rest.

## Later

- **Settings:** the file's place, format and whether it goes into git. Settle it with the first skill that needs a setting, such as a test command.
- **`` !`command` `` in a skill preloaded into a subagent:** the documentation does not say whether it runs. Test it before relying on it.
