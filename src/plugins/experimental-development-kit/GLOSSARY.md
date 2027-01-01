# experimental-development-kit

The language of the plugin: the kinds of skills it is made of, how they relate, and what they leave behind. Terms of the repository itself (own plugin, kit, pin) are in the root `CONTEXT.md`.

## Language

**Helper skill**:
A technique or a piece of knowledge used in the middle of other work, such as test-driven development.
_Avoid_: utility, craft skill

**Stage skill**:
One step of the development cycle whose result is the input of the next step, such as a plan.
_Avoid_: phase, workflow skill, block

**Task**:
The piece of work that notes belong to, named by the user. It may match a branch, but does not have to.
_Avoid_: change, run, ticket

**Note**:
The saved answer to one question asked for a **task**, about the codebase or about the world outside it. It is never changed.
_Avoid_: research, map, report

**Stale note**:
A **note** whose question was asked again; the newer note replaces it. A change in the code or the passing of time does not make a note stale.
_Avoid_: outdated, expired

**Intent**:
What a change is meant to do, stated by someone: in an issue, a file or the prompt, or inferred from the commits and the conversation. The code itself is never its source.
_Avoid_: assumptions, requirements, spec

### Review

**Finding**:
A problem that a change introduces or exposes, with the situation and the wrong result that prove it. It must be fixed, should be fixed or is minor.
_Avoid_: issue, comment, remark

**Judge**:
The agent that wrote neither the change nor the reviews. It checks every **finding** in the code, settles open questions and decides what the author hears.
_Avoid_: skeptic, verifier

### Tracker

**Tracker**:
The platform that holds the **issues** of a project, such as GitHub, Forgejo or Jira.
_Avoid_: provider, vendor, backend

**Issue**:
One item in a **tracker**, whatever the platform calls it. A **task** may have an issue, but does not need one.
_Avoid_: ticket, card, work item

**Status**:
Where an **issue** is in the work, from one list that is the same for every **tracker** and project. An issue has exactly one: `reported`, `needs-info`, `ready-for-agent`, `ready-for-human`, `in-progress`, `in-review` or `done`. An abandoned issue is `done` too; the reason is kept by the platform. Open and closed are not statuses but the state that the platform itself keeps.
_Avoid_: state, label, column

### Triage

**Triage**:
Deciding, without a person, whether a `reported` **issue** can be given to an agent. It ends with the **status** `ready-for-agent`, `ready-for-human` when nothing is left to answer but only a person can do the work, or `needs-info`; it never starts the work and never closes an issue.
_Avoid_: grooming, refinement, review

**Triager**:
The agent that judges one **issue** for **triage** and returns a **verdict**. It never writes to the **tracker**.
_Avoid_: issue agent, judge

**Verdict**:
What a **triager** returns: the **status** it chose, or `blocked` with the issues it needs first, or `unchecked` when it was not allowed to check the access, the reason and the comment to record.
_Avoid_: result, decision record

**Blocker**:
An open **issue** that has to be `done` before another one can start. It is kept in the **tracker**'s own dependencies, as "blocked by".
_Avoid_: prerequisite, parent

**Blocking question**:
A question about an **issue** that only a person may answer, so the issue waits in `needs-info`.
_Avoid_: open question, doubt

**Assumption**:
An answer that **triage** chose itself, because the question was not a **blocking question**. It is always written on the **issue**.
_Avoid_: guess, default

**Brief**:
What **triage** leaves on an **issue** that is `ready-for-agent` or `ready-for-human`: the expected behaviour, the acceptance criteria, the **assumptions** and what is out of scope.
_Avoid_: spec, plan, summary

**Door**:
Whether a change can be walked back. **Two-way**: `git revert` and a new deployment restore everything. **One-way**: they do not, because data, users or other systems have already moved on. When in doubt, a change is one-way.
_Avoid_: reversibility, risk

### Code structure

**Domain**:
An area of the CLI with its own contract, such as notes or the hooks of Claude Code. It is made of **slices**.
_Avoid_: module

**Slice**:
One concept of a **domain** with everything it needs, from the command to the files. Not a single operation.
_Avoid_: feature, layer

**Use case**:
One operation of a **slice**, named in the language of the business, such as recording a note.
_Avoid_: service, handler

**Facade**:
The contract of a **domain**: the only thing that the others may use, with its own types.
_Avoid_: barrel, re-export
