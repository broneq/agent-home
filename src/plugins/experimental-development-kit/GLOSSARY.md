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
