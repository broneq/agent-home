---

name: tracker
description: Knows which issue tracker this project uses and how the status of an issue is kept there. Use when issues are read, listed, created or changed, whenever the user names an issue ("take #42", "what is ready for an agent?", "weź #42") and whenever work on an issue starts, goes to review or ends, also when another skill asks for it.
argument-hint: "[what to do, such as: move #42 to in-review]"
allowed-tools: Read Bash("${CLAUDE_PLUGIN_ROOT}/bin/bdk" settings get tracker)
---

# Tracker

Request: $ARGUMENTS

The tracker of this project, from its settings:

```!
"${CLAUDE_PLUGIN_ROOT}/bin/bdk" settings get tracker
```

- **`not set`**: this project does not use the skill. Say so in one sentence, leave out everything below and go on with the request as if the skill did not exist.
- **`invalid`**: say what is wrong and stop before any call to a tracker.
- **Otherwise** read the file named after `kind` in `${CLAUDE_SKILL_DIR}/references/trackers/`: it names the tool and says how this tracker keeps what is described below. If there is no such file, the tracker is not supported: say so and stop before any call to a tracker, also when you know the platform.

The setting is in `.bdk/config.yaml`. `kind` is the name of a file in `references/trackers/`, without `.md`, and `statuses` lists only the names that differ from ours:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/broneq/agent-home/main/src/plugins/experimental-development-kit/config.schema.json
tracker:
  kind: <kind>
  statuses:
    reported: needs-triage
```

An issue has one status: `reported`, `needs-info`, `ready-for-agent`, `in-progress`, `in-review` or `done`. In the tracker it is named as in `statuses`, or else like the status itself. A new status replaces the old one. Leave everything else on the issue alone, such as other labels.

The caller decides what changes and when; you decide only how to do it in this tracker.
