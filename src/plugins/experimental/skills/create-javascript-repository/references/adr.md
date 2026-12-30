# ADR of the architecture

Follow the convention of the repository first: look for existing ADRs, their directory, numbering, front matter, language and index. Without one, use `docs/adr/NNNN-<slug>.md`, starting at `0001`, with an index in `docs/adr/README.md`.

One ADR holds the whole interview, because the decisions depend on each other. Later changes get their own ADR. The list of domains stays in `architecture.mjs`; the ADR explains why they are cut this way.

```md
# <The structure in one sentence>

Status: accepted, <date>. Standard: create-javascript-repository v<standard>.

## Context

<What the project does, for whom, and the constraints that shaped the choices.>

## Decision

- **Kind and layout:** <units and why each exists>
- **Structure:** <flat or domains, and why>
- **Domains:** <why the borders and directions are these; who owns which data>
- **Stack:** <framework, database, hosting, with the reason>
- **Tools:** <only what differs from the standard>

## Deviations from the standard

<Each rule or limit that this repository changes or drops, with the reason. "None" when there is none. An update reads this section.>

## Considered options

- **<Option>**: <why not>

## Consequences

<What becomes harder, and the signal that should reopen the decision.>
```
