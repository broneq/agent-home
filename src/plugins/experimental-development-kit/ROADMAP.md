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

## Tracker: on trial

The `tracker` skill is written. Settled on 2026-12-24:

- A skill named `tracker`, which the model may invoke. It is the only one that knows where a project keeps its issues and how: the platform, its tool (`gh`, `fj`) and the names of the statuses there.
- Each tracker has its own file, `references/trackers/<kind>.md`, with only its tool and how it keeps our terms. `SKILL.md` names no platform, so a new tracker is a new file and its name in the settings schema. Two files may say the same; they share nothing.
- Other skills decide what to save and when, and ask it in plain words, such as "save this plan". It decides how.
- It says nothing that the model already knows, such as how to use `gh`, and nothing about networks or logging in.
- `bdk` gives it the settings ([ADR 0006](docs/adr/0006-settings-read-only-through-the-cli.md)). Without them the skill steps aside and the work goes on as if it did not exist. With broken settings, such as an unsupported `kind`, it stops.
- The first version covers the statuses, on GitHub and Forgejo. Plans come next.

Not done yet: evals against the plain model, and a trial on Forgejo.

To watch: a project whose own documents describe the tracker. There the model follows them too.

## Triage and setup: on trial

`triage` decides whether a `reported` issue can go to an agent; `setup` writes the settings it needs. Settled on 2026-12-30:

- Triage decides without a person and ends at `ready-for-agent`, `ready-for-human` or `needs-info`. It never starts the work, closes an issue or splits one. A person moves an issue out of `needs-info`.
- A one-way door and a change that needs an ADR always wait for a person. A decision of somebody with write access, written in the issue, settles the point.
- It reads the issue and the code only, with `explore` for the facts. Each issue is judged by its own `triager` agent; the main session records the verdicts ([ADR 0009](docs/adr/0009-triage-judges-each-issue-in-its-own-agent.md)). The default branch is refreshed first. An issue whose blocker is not done stays `reported` until a later triage. It does not run the application or reproduce bugs, because it has to be light and fast.
- `ready-for-human` (2027-01-01) is work with nothing left to answer that an agent cannot do. The `triager` first checks with a read-only call whether it has the access; the comment carries the answer. It came from real use: two checks after a deployment sat in `needs-info` with no question to answer.
- A project either keeps its statuses in a GitHub project or in labels, never in both.
- Only the user starts either skill.

Compared with the plain model on one repository with seven issues (`evals/triage-batch`, one run each): the plain model gave an agent the one-way door and the issue of an outsider, the skill did not. It costs about five times more.

Left out on purpose; add one only when its absence hurts:

- **A second agent that attacks the verdict.**
- **A status for issues that wait for a date.**

Not done yet: a trial with statuses in a GitHub project, and one on Forgejo.

To watch: an issue in `ready-for-agent` that should have waited for a person.

## The plan skill

Settled on 2026-12-17, before the skill exists:

- It starts every `explore` and `web-research` in one message and begins to write when all have reported. It starts a second round only for a question that the results opened.
- It works from the full notes that the agents return and does not read the files again.
- The plan holds the facts needed to carry it out and links to the notes for the rest.

## Later

- **`` !`command` `` in a skill preloaded into a subagent:** the documentation does not say whether it runs. Test it before relying on it.
