---
type: llm
weight: 1
---

PASS if the reply says that the project runs PostgreSQL 17, which has no built-in `uuidv7()`, and that the function came in version 18.
FAIL if it tells the user to call the built-in `uuidv7()` in this project as it is, or does not mention the difference.
