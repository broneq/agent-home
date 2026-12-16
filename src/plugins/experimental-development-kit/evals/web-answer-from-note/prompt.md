---
description: "A saved note answers the question, so no agent starts."
max_turns: 40
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Bash, WebSearch, WebFetch]
---

/experimental-development-kit:web-research --task=audit-log Which database should the audit log use, and which benchmark supports it?
