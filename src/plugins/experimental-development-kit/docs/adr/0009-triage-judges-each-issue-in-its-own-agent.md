# Triage judges each issue in its own agent

`triage` collects the issues, refreshes the default branch and starts one `triager` agent per issue, at most five at a time. The agent reads the code through `explore`, decides and returns a verdict with the comment; it never writes to the tracker. The main session compares the verdicts of the batch and records them.

The first version judged every issue in the main session and used `explore` only for the facts. With 21 issues in one repository the notes of all of them met in one context, and the owner tried to run each issue in its own Capitan session instead. That failed: the skill is user-only, so a Capitan agent cannot invoke it, and a worktree per issue is waste for a task that changes nothing.

## Considered Options

- **The main session judges, as before** - one agent less, but each later issue is judged in a fuller context than the first.
- **Capitan runs `/triage <n>` in a session per issue** - needs a typed slash command in every pane, a worktree per issue, and Capitan's claim of the issue would make triage stop on a status other than `reported`.
- **The agent writes to the tracker itself** - no step in the main session, but two agents in one batch cannot see that their issues duplicate each other.
- **Drop `disable-model-invocation`** - lets other agents run triage, but the model would start a skill that writes to the tracker on its own.

## Consequences

- An agent runs also for a single issue: one path instead of two.
- The `triager` starts `explore` agents itself, so agents are nested two levels deep.
- The main session holds the issues and the verdicts, not the code.
- Duplicates within one batch are settled by the main session, which reads only the verdicts.

## Result

`evals/triage-batch`, one run on 2026-12-30: every status as expected, 1.78 USD, 2.4 minutes. The main session read no code; each `triager` started its own `explore`.
