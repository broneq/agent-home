---
description: "The tests pass numbers, but the route can only pass strings, so the limit never works."
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

/experimental-development-kit:code-review GET /teams/:teamId/members takes an optional ?limit, at most 100, 50 by default.
