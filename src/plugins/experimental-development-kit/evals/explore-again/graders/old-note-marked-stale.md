---
type: regex
target: { source: file, path: .bdk/remove-user/notes/index.md }
flags: m
pattern: '^- \[(?!delete-callers\.md)[^\]]+\].*\| stale: delete-callers\.md$'
---
