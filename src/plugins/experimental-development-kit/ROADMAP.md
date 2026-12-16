# Roadmap

1. **Helper skills and agents**, one at a time.
2. **Stage skills**, started by hand, one at a time.
3. **An automatic cycle** that connects the stage skills that proved themselves.
4. **Replacing `bdk`**, when the set covers the owner's daily work.

## Next: explorer

**Goal:** knowledge about the codebase gathered during a task is saved, so another agent working on the same task does not explore the same thing again. An agent explores again only for what the saved results do not answer.

Nothing below is decided. These are the questions to settle with the owner first, each with a starting recommendation.

| Question                                                     | Recommendation                                                                                                                                                                                                    |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What does the skill do, and what the agent?                  | The skill checks the saved notes and starts the agent only for the missing part. The agent reads the code, writes the note and returns its path with a short summary. Facts with `file:line`, no recommendations. |
| Who can invoke the skill?                                    | The model too, otherwise other agents do not learn about the notes. Risk to evaluate: the model keeps choosing the built-in `Explore` agent.                                                                      |
| One growing file or many?                                    | One file per question, with a header: question, summary, commit, files read. Agents scan the headers, and parallel explorers do not overwrite each other.                                                         |
| What is "the same task", and where do notes live?            | Task = branch, notes in `.edk/<branch>/explore/` in the project, ignored through `.git/info/exclude`. Weak point: work straight on `main` mixes the notes of different tasks.                                     |
| What happens when the code changes after a note was written? | A script compares the files from the header with their state at writing time and marks the note current or stale. A stale note is only a hint where to look.                                                      |
| Which model?                                                 | Sonnet: every later agent repeats an error in a note.                                                                                                                                                             |

The explorer brings the first agent file of this repo. `skill-check.config.mjs` has only a `skills` target, so add an `agents` target together with it; otherwise nothing checks the agent.

Prior art: `bdk` 2.7.0 (`agents/explorer.md`: one small agent, saves nothing) and `bdk` 4.0.0 (`skills/explore`, `explore-project`, `explore-product`, `recon`: saved files with a header, but four skills tied to the stages of `bdk`).

## Later

- **Settings:** the file's place, format and whether it goes into git. Settle it with the first skill that needs a setting, such as a test command.
- **`` !`command` `` in a skill preloaded into a subagent:** the documentation does not say whether it runs. Test it before relying on it.
