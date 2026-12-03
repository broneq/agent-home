---

name: dispatch
description: Sends a zlecenie (a task for another repository from the repo map) to that repository without leaving this session - to its running Capitan, to a new Claude Code session in its Herdr workspace, or stops when someone else already works there. Use when the user wants to hand off work, a fix or an idea to another repo, e.g. "zleć to do bdk", "dispatch this to capitan", "/dispatch mail-triage ...".
argument-hint: "<repo> <zlecenie>"
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/dispatch.mjs *), Bash(herdr agent get *)
---

# Dispatch

A zlecenie is a task for another repository from the repo map. Work inside the current repository is not a zlecenie: do it here, or let Capitan delegate it.

The script decides the route; you never pick one yourself:

- **capitan**: a Capitan runs in the target repo. It opens the zlecenie as a task and sends `finished` back to this session.
- **new-session**: no session runs there. A new Claude Code session starts in a new tab of the repo's Herdr workspace, in the main checkout.
- **stop**: another session works there (even an idle one). Nothing is sent.

## Steps

1. Find the target repository. When `$ARGUMENTS` or the conversation names it exactly, use that name. Otherwise run `node "${CLAUDE_SKILL_DIR}/scripts/dispatch.mjs" --list` and match by name and description; when two entries fit, ask the user.
2. Write the zlecenie so it stands on its own: the receiving session has none of this conversation. State what to do, why, the facts and paths it needs, and what counts as done. Write it in the language the user uses with you. Do not start it with `/`.
3. Take this session's name from the `This session is <name>` line of `ListAgents`. Send the zlecenie with the text in a quoted heredoc:

   ```sh
   node "${CLAUDE_SKILL_DIR}/scripts/dispatch.mjs" <repo> --session <name> <<'EOF'
   <zlecenie>
   EOF
   ```

   The script appends an `Origin:` line naming this repo, session and pane. Without `ListAgents`, leave `--session` out: Capitan then cannot report back.
4. Report the JSON result in one or two lines:
   - `capitan`: sent to Capitan in pane `<pane>`; its `finished` comes back here as a message.
   - `new-session`: agent `<agent>` started in workspace `<workspace>`; the user follows up in that pane.
   - `stop`: list the sessions (pane, status, title) and tell the user to look at them. Do not send to them and do not start another session.
   - `error`: show `message`. For `missing-checkout` offer `git clone <source> <path>`, and dispatch again only after the user agrees.

If the script fails while prompting (for example `timeout`), check the target with `herdr agent get <pane or agent>` before anything else. Never send the zlecenie again blindly: it may already be running.
