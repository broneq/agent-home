---
description: "Correct code whose refusal of non-owners has no test."
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

/experimental-development-kit:code-review Only an owner of the team may add members; everyone else gets 403. Adding somebody twice gives 409.
