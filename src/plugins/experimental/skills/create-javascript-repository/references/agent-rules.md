# Rules for agents

Copy the block below into `AGENTS.md`, markers included. `v1` is the `standard` in `architecture.mjs`, and `architecture.spec.mjs` checks that they match. The rules of the project itself go outside the markers, because an update replaces the block.

Leave out the lines that do not apply. For `flat`: "Where new code goes", the data owner line and the use case line. Otherwise: the backend or frontend lines, when no unit has that layout.

```md
<!-- architecture:start v1 -->
## Architecture

`architecture.mjs` lists the units, the domains, their allowed dependencies and the owner of each kind of data. Read it before you add a file. `pnpm verify` enforces it.

Where new code goes:

1. It extends an existing concept: a new use case in that slice, or on a frontend a new file in the layer of that domain.
2. It is a new concept of an existing domain: on a backend a new slice, named with a noun.
3. It is a new area with its own language or data: a new domain. Ask the user first.
4. It knows no domain: `shared/`, once a second domain needs it. Until then it stays with its user.

- Backend: other domains and `main.ts` use only `facade.ts`. It declares its own types and copies only the fields they name. Sibling slices use only `entry.ts`.
- Backend: `commands/`, `http/` and `jobs/` call a use case. Only a use case calls another domain. Only `store/` reaches stored data.
- Frontend: other domains and routes use only `public.ts`. A component gets its data as props.
- Data has one owner domain. Another domain asks its facade.

When a boundary check or a limit fails, move or split the code. Changing `architecture.mjs`, `tooling/` or a limit needs the approval of the user, and a new boundary rule needs a canary.

## Names and comments

- A name says what the thing does, so that a reader needs neither the body nor a comment.
- A use case file is a verb and its object in the language of the business, `create-account-for-unregistered-user.ts`, and exports the function of the same name.
- The need for a comment means that the code is unclear: rename, split, or add a type or a test. A comment stays only for a fact that the code cannot show, such as a vendor limit or a security risk, and starts with `Reason:`.
- In a code review, check each comment: is it true, and could a name, a split, a type or a test replace it? If so, request that change.

## Decisions

Read the ADRs before you change the structure or a rule. A change of a decision is a new ADR.
<!-- architecture:end -->
```
