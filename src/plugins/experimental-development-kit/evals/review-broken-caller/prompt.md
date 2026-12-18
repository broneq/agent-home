---
description: "Renaming an event breaks a job that builds the event name from strings and is not in the diff."
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

/experimental-development-kit:code-review Rename the event of a removed member to member.left, because members also leave on their own. Nothing else may change.
