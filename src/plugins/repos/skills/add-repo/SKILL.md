---

name: add-repo
description: Adds the current repository to the owner's repo map (the list `dispatch` routes cross-repo tasks by) - public repositories in agent-home's src/global/REPOS.md, all others in a local file outside git. Use when the user says "add this repo to the map", "add-repo", or dispatch reports an unknown repo that should be known.
allowed-tools: Bash(${CLAUDE_SKILL_DIR}/scripts/repo-info.sh)
---

# Add repo

The repo map lists repositories, not projects: one entry per repository, and projects in its subdirectories are described in that entry.

1. Run `"${CLAUDE_SKILL_DIR}/scripts/repo-info.sh"` from the current repository. It prints the main checkout, its `path` and `source` as they go into the entry, a suggested `name` and both map files.
2. If it prints `already-listed`, show that entry and offer to update it instead of adding a second one. Stop unless the user wants the update.
3. Choose the file. Only the owner's public repositories (a public remote, e.g. a public GitHub repo) go to `public-map`. Everything else - private or remote-less personal repositories, work repositories (employer, client) - goes to `local-map`. When you cannot tell from the remote, ask the user.
4. Write the description: one or two English sentences on what the repository is and what work goes there, from its README, `CLAUDE.md` or manifest. Name subdirectories that hold separate projects. `public-map` is a public file: never put people's names, health, finance or other personal details, credentials or internal hostnames in it.
5. Add the entry in the format shown at the top of `public-map`, as the last entry of the file. If `local-map` is missing, create it (and its directory) with a `# Repo map (local)` heading first. The name must be unique across both files.
6. Show the entry and the file it went to. Changes to `public-map` stay uncommitted in agent-home; say so.
