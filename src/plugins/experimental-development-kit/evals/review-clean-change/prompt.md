---
description: "A correct and tested change; the review should find nothing that matters."
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

/experimental-development-kit:code-review Removing the last owner of a team is refused with 409. Other owners and ordinary members can be removed.
