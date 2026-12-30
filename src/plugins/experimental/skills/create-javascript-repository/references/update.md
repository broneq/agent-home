# Update a repository to the current standard

The project may have changed a rule on purpose, so nothing is overwritten without a decision.

1. **Read the decisions**: all ADRs, `AGENTS.md`, `architecture.mjs`, `eslint.config.mjs` and `tooling/`. Note each deliberate deviation and its source.
2. **Compare** each file of the template with the project, and the rules of `SKILL.md` with its configuration. Done when every difference is on the list.
3. **Decide on each difference** and show the list to the user: what differs, its effect on the code, and a proposal.
   - **Adopt**: a file, a rule or a setting is missing in the project.
   - **Adapt**: the project has its own rule that the new version must keep.
   - **Skip**: an ADR rules it out. Name the ADR. Leave out the whole rule: its file, its import, its canaries and each line about it in `AGENTS.md`.
   - **Ask**: a value or a file is there but different, and no document says why.
4. **Apply** what the user approved. Replace the block between the markers in `AGENTS.md` as a whole, minus the skipped rules, and set `standard`.
5. **Fix the code** that a new rule reports. When there is too much for one change, agree on the order with the user; a rule goes in when its code passes, not as a warning.
6. **Record** a changed decision, and each new deviation, in a new ADR.
7. **Verify** with step 5 of `SKILL.md`.
