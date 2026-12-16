# Agents that read untrusted text have no `Bash`, and the main session keeps the index

`web-researcher` reads public pages and `explorer` reads code that includes other people's packages. Either can contain text written to steer an agent. The owner works with permission prompts turned off, so nothing would stop a command such text talked the agent into, and a ban written in the prompt is only a request. Both agents therefore have no `Bash` and no `Agent` tool: `explorer` has `Read`, `Grep`, `Glob` and `Write`, and `web-researcher` has `WebSearch` and `WebFetch` as well.

Appending to a shared `index.md` without overwriting a row of another session needs `>>`, so the main session writes the index and the `.gitignore`. The agent writes only its note. Both skills keep their notes in one directory per task, `.bdk/<task>/notes/`, with one index, so a later stage skill reads everything known about the task in one place.

## Considered Options

- **`Bash` limited by the prompt to reading, `curl` and `gh`** - gives literal quotes of pages and the source of packages that are not installed, but one followed instruction is enough to run anything.
- **A hook that filters the agent's commands** - has to recognise every harmful command; removing the tool needs no list.
- **The agent returns the note and the main session writes it** - removes `Write` too, but fills the main conversation with the whole note, which is what the agent is there to avoid.

## Consequences

- `web-researcher` quotes literally only from installed packages. `WebFetch` returns another model's reading of a page, so pages are paraphrased.
- `explorer` does not see the git history.
- A risk remains: `Read` with `WebFetch` could carry file contents out in an address, and `Write` could reach a file other than the note. Only instructions guard against that. If one fails in practice, add a hook.
