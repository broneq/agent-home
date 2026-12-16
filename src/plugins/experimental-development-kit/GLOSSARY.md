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
The saved answer to one topic explored in the codebase for a **task**. It is never changed.
_Avoid_: research, map, report

**Stale note**:
A **note** whose topic was explored again; the newer note replaces it. A change in the code does not make a note stale.
_Avoid_: outdated, expired
