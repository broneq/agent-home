# Research agents cannot write, and a hook saves their notes

`web-researcher` reads public pages and `explorer` reads code that includes other people's packages. Either can contain text written to steer an agent. The owner works with permission prompts turned off, so nothing would stop a command such text talked the agent into, and a ban written in the prompt is only a request. Both agents therefore have no `Bash`, no `Agent` and no `Write`: `explorer` has `Read`, `Grep` and `Glob`, and `web-researcher` has `WebSearch` and `WebFetch` as well.

The agent returns the whole note as its last message. A hook, `bdk hooks save-note`, checks the header, writes the file and appends a row to the index. Writing text is the slow part of the work (9-17 s of a 31-42 s run, measured on 2026-12-17), so each text is written by a model once. A plan needs the full notes, not summaries, so the session that started the agents has them without another read.

Both skills keep their notes in one directory per task, `.bdk/<task>/notes/`, with one index, so a later stage skill reads everything known about the task in one place.

The agents of `code-review` do have `Bash`; [ADR 0005](0005-three-reviews-and-a-judge.md) says why.

## Considered Options

- **The agent writes the note and returns a summary; the main session appends the index row** - the first version. It costs a summary, a turn for the index and a turn to read the notes back, and the agent needs `Write`.
- **The agent returns the note and the main session writes it** - the model writes the same text twice.
- **No files, only the conversation** - the notes are lost to a new session, to `/clear` and to the one who carries out the plan.
- **`Bash` limited by the prompt to reading, `curl` and `gh`** - gives literal quotes of pages and the source of packages that are not installed, but one followed instruction is enough to run anything.
- **A hook that filters the agent's commands** - has to recognise every harmful command; removing the tool needs no list.

## Consequences

- The whole note enters the conversation that started the agent, also when only a short answer was needed.
- In auto mode the report goes through the `SubagentHandback` tool, so the hook listens to `PostToolUse` of that tool as well as to `SubagentStop`. There it ignores the last message: an agent sometimes writes the note as text too, in other words, and it was saved twice. An agent that did not get the tool in auto mode would leave no note; that has not happened in the trials.
- The task and the file name come from the agent, so the hook accepts only plain names, stays inside `.bdk/<task>/notes/` and never overwrites. It repairs a missing end of the header, which an agent left out in one of the first eval runs. A note that still has no safe place is not saved and the hook tells the user; the main session does not learn about it and may say that the note is saved; the agent is not asked to write it again, because the text is already in the conversation.
- `web-researcher` quotes literally only from installed packages. `WebFetch` returns another model's reading of a page, so pages are paraphrased.
- `explorer` does not see the git history.
- A risk remains: `Read` with `WebFetch` could carry file contents out in an address. Only instructions guard against that. If they fail in practice, add a hook.
