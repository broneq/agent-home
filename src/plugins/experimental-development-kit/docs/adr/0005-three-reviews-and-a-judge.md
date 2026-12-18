# Code review runs three independent reviews, and a judge checks them

`code-review` starts three reviews that do not know of each other: an agent with a one-sentence prompt, the built-in `/code-review`, and the `reviewer` agent, which looks only at intent, tests and documentation. A fourth agent with a fresh context, `review-judge`, merges them, checks every claim in the code, settles what they left open, and sets the levels.

The first version, never committed, split the change into packets of 40k tokens for agents with roles, gave them 72 rules copied from `bdk`, and counted the answers with a script. On 2026-12-17 it was compared with other reviews on two merged pull requests of other people. A Fable session that did not know the authors checked every claim and gave points from 0 to 10:

| Review                           | cookout #1278 | sandcastle #1873 | Cost of both |
| -------------------------------- | ------------- | ---------------- | ------------ |
| plain model, one-sentence prompt | 7.5           | 8.5              | 3.61 USD     |
| the version with packets         | 7             | 8.5              | 18.20 USD    |
| built-in `/code-review`          | 8             | 7                | 2.97 USD     |
| `mattpocock-skills:code-review`  | 6             | 5                | 4.39 USD     |

Three observations led to this design:

- **The plain model and the built-in review miss different things.** Each was best once, and together they found every problem that had to be fixed.
- **Packets and rules did not pay.** The version with packets was better only at intent, tests and documentation, which is now the work of `reviewer`. The judge called its rule counts noise.
- **An open question hid a serious problem.** A reviewer wrote that it had not checked whether older clients can read the new data. They cannot. `review-judge` therefore settles open questions before it reports.

## Result

A third pull request, sandcastle #1871, had no part in the design. Same blind judge:

| Review                  | Points | Cost     | Time  |
| ----------------------- | ------ | -------- | ----- |
| this skill              | 8.5    | 5.07 USD | 8 min |
| plain model             | 7.5    | 2.16 USD | 5 min |
| built-in `/code-review` | 7      | 1.32 USD | 3 min |

All three found the one problem that had to be fixed there. The skill was ahead in coverage. On the first two pull requests it found every known problem that had to be fixed, for 7.74 and 6.76 USD, but its instructions were written after reading those.

A second run on sandcastle #1873, judged blind next to the first one and three of the earlier reviews, shows how steady this is. Both runs of the skill got 9, the plain model and the version with packets 7.5, the built-in review 7. The second run cost 7.42 USD. Both runs found the same problems that had to be fixed and differed only in smaller ones. The judge had given the plain model and the version with packets 8.5 the first time, so points compare only within one judging.

## Considered Options

- **Only the plain model** - a third to a half of the cost, and enough for a small change. It missed one serious problem in each of the first two pull requests.
- **Only the built-in review** - the cheapest, but it says nothing about tests and calls everything important.
- **The main session merges the reviews** - one agent less, but it often wrote the code and knows the author's reasons.
- **`reviewer` and `review-judge` without `Bash`**, as in [ADR 0003](0003-research-agents-without-bash.md) - the plain and the built-in review have it anyway and read the same code, so the ban would protect nothing.

## Consequences

- The context of one agent is no longer kept under 120k tokens: the agents peaked at 94k-230k. In these trials the size of the context did not decide the quality. A change above about 4,000 lines is still divided, which has not been tried.
- The built-in review runs at the level `high`, given explicitly and never higher. Without a level it takes the last one the user typed; at `max` one review took about 37 minutes and cost many times more.
- The built-in review is not ours and can change with any version of Claude Code. When `skillOverrides` turns it off, the skill goes on with two reviews and says so. That was tried only on a small case.
- One run for each review is little evidence: half a point is not a difference.
- No review could run the code of these pull requests.
- The small cases in `evals/review-*` show that the skill works, not that it is better: the plain model solves them too.
