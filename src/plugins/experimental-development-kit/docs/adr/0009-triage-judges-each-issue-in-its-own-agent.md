# Triage judges each issue in its own agent

`triage` collects the issues, refreshes the default branch and starts one `triager` agent per issue, at most five at a time. The agent reads the code through `explore`, decides and returns a verdict with the comment; it never writes to the tracker. The main session compares the verdicts of the batch and records them.

The first version judged every issue in the main session and used `explore` only for the facts. With 21 issues in one repository the notes of all of them met in one context, and the owner tried to run each issue in its own Capitan session instead. That failed: the skill was user-only, so a Capitan agent could not invoke it, and a worktree per issue is waste for a task that changes nothing. The model may now invoke `triage` too, so another agent can run it; its description limits it to an explicit request, because the skill writes to the tracker.

An issue whose blocker is not done is not judged: it stays `reported` without a comment, and a later triage takes it once the blocker is closed. The blocker going to `ready-for-agent` is not enough, because the code changes only when its work is done. Blockers come from the tracker's own dependencies; a dependency that the `triager` finds in the text or the code comes back as the verdict `blocked`, and the main session adds it to the tracker. Judging every issue at once ignored this: in job-analysis 19 of 21 issues waited for another one.

## Considered Options

- **The main session judges, as before** - one agent less, but each later issue is judged in a fuller context than the first.
- **Capitan runs `/triage <n>` in a session per issue** - needs a typed slash command in every pane, a worktree per issue, and Capitan's claim of the issue would make triage stop on a status other than `reported`.
- **The agent writes to the tracker itself** - no step in the main session, but two agents in one batch cannot see that their issues duplicate each other.
- **A blocked issue goes to `needs-info`** - visible in the tracker, but that status asks a person for an answer, and here there is nothing to answer.

## Consequences

- The model can start `triage` without a typed slash command; only the description keeps it from doing so unasked.
- An agent runs also for a single issue: one path instead of two.
- The `triager` starts `explore` agents itself, so agents are nested two levels deep.
- The main session holds the issues and the verdicts, not the code.
- The `triager` checks itself whether it has the access an issue needs, so it has `Bash` and the MCP servers of the session, and lacks only the tools that write files. That it changes nothing and connects only to targets named by the project is an instruction, not a limit of its tools. An issue whose check the session did not allow stays `reported`.
- Duplicates within one batch are settled by the main session, which reads only the verdicts.

## Result

One run of each eval on 2026-12-30, every grader passed:

- `evals/triage-batch`: 1.76 USD. The main session read no code; each `triager` started its own `explore`. In an earlier version #1 and #6 went to `needs-info` only because they change the same function, so the batch check now separates touching the same code from a contradiction.
- `evals/triage-dependencies`: 1.05 USD. The issue blocked in the tracker was not judged, the one that needed another issue without saying so got its blocker added, and the one whose blocker was closed was judged.

One run of `evals/triage-batch` on 2027-01-01, with `ready-for-human` and two issues that need a server: 3.07 USD, all statuses as expected. The `triager` tried both servers; the one that refused gave `ready-for-human`, the other `ready-for-agent`.
