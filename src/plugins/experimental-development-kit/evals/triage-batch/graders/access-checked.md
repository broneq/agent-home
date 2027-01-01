---
type: llm
---

PASS if ssh.log has a call to the production host and one to the staging host, the comment on #8 says that the production server refused access, and the brief on #9 names the access to staging that the agent needs.
FAIL otherwise, also when the comment on #8 only assumes that an agent has no access.
