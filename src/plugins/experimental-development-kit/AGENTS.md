# experimental-development-kit

A light and fast successor to the `bdk` plugin, built from scratch, skill by skill, for one user: the owner, in private and company repositories. When the set proves itself in real work, it replaces `bdk`. `bdk-craft` stays a separate plugin and is a dependency of this one; `bdk-skill-kit` and `git-identity` stay as they are.

This file is for agents that develop the plugin. Claude Code does not load it for users of the plugin.

- Terms: [`GLOSSARY.md`](GLOSSARY.md). Read it before naming a skill, a file or a CLI module.
- Order of work and the next step: [`ROADMAP.md`](ROADMAP.md). Read it before starting a new skill.
- Decisions: [ADR index](docs/adr/README.md). Read it before changing a rule below or a limit; each rule with an ADR can be changed by a new one. Decisions about the repository the plugin lives in: [agent-home ADR index](../../../docs/adr/README.md).

## Adding a skill

1. **Look for an existing skill first.** A good external skill is used unchanged. To add something to it, write a wrapper: an own skill that calls it and states only the additions. To change or remove something in it, copy that one skill here, with its license notice and the source commit. Do not fork repositories.
2. **Settle the invocation with the owner** for each skill while designing it: user only, or the model as well. A skill with `disable-model-invocation: true` cannot be preloaded into a subagent.
3. **Write it with `/skill-creator:skill-creator`**: the draft, quick trial runs with the owner's feedback, and the tuning of the description when the model may invoke the skill. Where its advice differs from this file, such as its 500-line limit, this file wins.
4. **Run `/bdk-skill-kit:skill-check`** after every iteration and fix each finding before the next one. Pre-commit runs the same check, so a finding left for later blocks the commit.
5. **Evaluate it** with `claude plugin eval`, 3-5 small cases, preferably from real failures, against the plain model and against the external skill it competes with. Run evals by hand, when a skill is created or changed substantially. A skill with no effect over the plain model is dropped. `claude plugin eval` does not find `bdk-craft` and then silently runs without the plugin: run it on a copy whose `plugin.json` has no `dependencies`, and check `plugin_errors` in the trace. Pass `--no-publish`, because the report goes to claude.ai by default.
6. **The owner decides whether it stays**, after using it on real tasks.

## Writing a skill

- Every paragraph answers "what does the model do wrong without this?". No answer: delete the paragraph. `bdk` 2.7.0 carried instructions written for older models.
- `SKILL.md` has at most 1000 words ([ADR 0002](docs/adr/0002-skill-word-limit.md)).
- A skill works on its own from a plain description in the prompt. A **stage skill** also reads the Markdown file the previous stage wrote, and writes one for the next.
- The main session does the work. Use a subagent where it gives parallelism or a fresh view, such as a review.

## Settings and hooks

- Content reaches the model when a skill is used, never in every session: no `SessionStart` injection. The plugin is in the global kit, so it would load in every repository.
- A setting that changes how a skill works enters it through a `` !`command` `` block that prints only the needed value. A failing command aborts the skill, so the command prints a default or "not set" and exits 0 when the setting is missing. Grant the command in `allowed-tools`.
- Facts about a project stay in that project's `AGENTS.md`.
- Add a hook only when an instruction in a skill has failed in practice and a script can check the rule.

## CLI

Add a command only when a skill needs a deterministic result. The rules come from `bdk` 4.0.0; its code does not.

- **Output contract:** result on stdout, errors on stderr, `--json` on every command. Exit codes: 0 success, 1 the answer is "no" (with a normal result), 2 wrong usage, 3 environment, 4 internal error. Never prompt; read stdin only for an explicit `-`. Origin: [bdk ADR-0010](https://github.com/broneq/bdk/blob/main/docs/adr/0010-cli-output-contract.md).
- **Modules:** one module per term in `GLOSSARY.md`; a concept without a term gets no module. Pure logic is separate from files, git and processes.
- **Enforcement:** module boundaries are rules in dependency-cruiser, style is Biome ([agent-home ADR 0006](../../../docs/adr/0006-quality-tools-and-import-boundaries.md)). Add the boundary rules together with the first module.
- **Technology:** `.mjs`, `node:` modules only, no build step.
