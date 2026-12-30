# Interview

## Before the first question

Read what exists: `AGENTS.md`, `CLAUDE.md`, `README.md`, a PRD, ADRs, a glossary, `package.json`. When they answer a question, state the answer with its source and ask whether the user agrees or wants to add something. Ask only what stays open.

Ask in rounds: everything that can be answered now goes into one round, with a recommended answer for each question. An answer can open the next round.

## Questions

1. **Purpose**: what does the project do, and who uses it?
2. **Kind**: CLI, library, backend, frontend or full-stack?
3. **Language**: TypeScript by default.
4. **Stack**: propose the framework, the database and the place where it runs, with the reason in one sentence each.
5. **Structure**: `flat` or `domains`? Recommend `flat` for a library or a CLI with one job, and `domains` as soon as there are two areas with their own language or data.
6. **Domains** (only with `domains`): which areas does the description name, and which one needs which? Propose the names and the direction. Name only what the description supports; the list may be empty.
7. **Data** (only with `domains`): what does the project store, and which domain owns each kind? Two owners for one kind mean that the domains are cut wrong.
8. **Layout**: a pnpm workspace by default, also for a single application. A single package when the user prefers it.
9. **CI**: GitHub Actions, GitLab CI or none.
10. **Limits**: show the limits from `tooling/quality.mjs` and ask whether to change any.

## Summary for approval

Show the directory tree, the full `architecture.mjs`, the stack, and each deviation from the standard. Write files only after the user approves it.
