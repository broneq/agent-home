---

name: setup
description: Connects a project to its issue tracker for the other skills of this plugin - detects GitHub or Forgejo, maps the statuses to labels or to a GitHub project, creates the missing ones and writes .bdk/config.yaml. Use when a project has no tracker settings yet or they have to change.
disable-model-invocation: true
allowed-tools: Read Bash("${CLAUDE_PLUGIN_ROOT}/bin/bdk" settings *)
---

# Setup

The settings file, and what it says about the tracker now:

```!
"${CLAUDE_PLUGIN_ROOT}/bin/bdk" settings path
"${CLAUDE_PLUGIN_ROOT}/bin/bdk" settings get tracker
```

Look first, then ask everything in one round with a recommended answer to each question. Change nothing, in the tracker or on disk, before the user has agreed.

## 1. Look

- **Platform**: from `git remote -v`. `gh` serves GitHub, `fj` serves Forgejo. Another platform is not supported: say so and stop.
- **Access**: read one issue list with the tool. When that fails, give the user the login command and stop.
- **Existing names**: the labels of the repository. On GitHub also the projects of its owner, and the options of the `Status` field in those linked to the repository or holding its issues.
- **Settings**: with a file in place this is a change of it. Keep what the user does not want to change, and look for statuses that the tracker still lacks: a newer version of this plugin may have added one.

Read `${CLAUDE_PLUGIN_ROOT}/skills/tracker/references/trackers/<kind>.md`: it says how the statuses are kept there.

## 2. Agree

**Where the statuses live** - only on GitHub: in a project or in labels. Recommend the project when the repository already has one. One place holds all of them.

**The map** - a table with all statuses, the existing name each one gets, and what has to be created:

| Status            | Meaning                                     |
| ----------------- | ------------------------------------------- |
| `reported`        | new, nobody has looked at it yet            |
| `needs-info`      | waits for an answer from a person           |
| `ready-for-agent` | described well enough for an agent to start |
| `ready-for-human` | described well, but only a person can do it |
| `in-progress`     | somebody works on it                        |
| `in-review`       | the work waits for a review                 |
| `done`            | closed, finished or abandoned               |

Use an existing name when it means the same, such as `Todo` for `reported`. Two statuses never share a name. With labels, `reported` and `done` need none: an open issue without a status label is `reported` and a closed one is `done`.

## 3. Create what is missing

Create only what the user agreed to. Never rename or delete a label or an option.

Adding an option to a project field replaces the whole list. Use the GraphQL mutation `updateProjectV2Field` and send every existing option with its `id`, `name`, `color` and `description`, then the new ones. An option sent without its `id` loses its value on all items. Compare the options and the status of the items before and after.

## 4. Write the settings

Write to the path above, which is in the main checkout also when you are in a worktree. `statuses` lists only the names that differ from ours:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/broneq/agent-home/main/src/plugins/experimental-development-kit/config.schema.json
tracker:
  kind: github
  project:
    owner: octocat
    number: 1
  statuses:
    reported: Todo
```

Leave out `project` when the statuses are labels.

The file belongs in git. When `git check-ignore` reports it, change the rule in `.gitignore` from `.bdk/` to `.bdk/*` and add `!.bdk/config.yaml` below. Notes need no rule: each of their directories ignores itself.

Run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" settings get tracker` and fix the file until it prints the settings.

## 5. Report

The map, what was created, and the files to commit; do not commit them. The next step is `/experimental-development-kit:triage`.
