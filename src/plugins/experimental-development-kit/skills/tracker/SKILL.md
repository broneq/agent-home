---

name: tracker
description: Knows which issue tracker this project uses (GitHub, Forgejo) and how the status of an issue is kept there. Use when issues are read, listed, created or changed, whenever the user names an issue ("take #42", "what is ready for an agent?", "weź #42") and whenever work on an issue starts, goes to review or ends, also when another skill asks for it.
argument-hint: "[what to do, such as: move #42 to in-review]"
allowed-tools: Bash("${CLAUDE_PLUGIN_ROOT}/bin/bdk" settings get tracker)
---

# Tracker

Request: $ARGUMENTS

The tracker of this project, from its settings:

```!
"${CLAUDE_PLUGIN_ROOT}/bin/bdk" settings get tracker
```

If it is `not set` or invalid, say so and stop, before any call to a tracker, also when the git remote or the project's documents name one: the user turns this on for each project. The setting is in `.bdk/config.json`; `statuses` lists only the names that differ from ours below:

```json
{ "tracker": { "kind": "github", "statuses": { "reported": "needs-triage" } } }
```

Tool: `gh` for `github`, `fj` for `forgejo`.

An issue has one status: `reported`, `needs-info`, `ready-for-agent`, `in-progress`, `in-review` or `done`. On GitHub and Forgejo it is a label, named as in `statuses` or else like the status itself, and a new status replaces the old one. `done` is a closed issue and needs no label. Leave all other labels alone.

The caller decides what changes and when; you decide only how to do it in this tracker.
