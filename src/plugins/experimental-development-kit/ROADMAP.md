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
- **A CLI or a script for the index.** Notes never change, so each agent appends its own row.
- **Running the application**, for example to see a screen. The agent only reads code.

To watch: the model choosing the built-in `Explore` agent instead of the skill.

## Later

- **Settings:** the file's place, format and whether it goes into git. Settle it with the first skill that needs a setting, such as a test command.
- **`` !`command` `` in a skill preloaded into a subagent:** the documentation does not say whether it runs. Test it before relying on it.
