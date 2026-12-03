# Bump and sync are separate commands over one pure plan function

Updating external plugins (R1.6) is two operations. **Bump** compares upstream with the pin and writes the new `sha` to `marketplace.json`: it changes only the repo. **Sync** compares the pin with the installed state and brings the machine to the state in the repo: it never changes pins. Both use an I/O-free function that computes the list of changes from three states (upstream, pin, installed); `git ls-remote`, reading `installed_plugins.json` and the `claude plugin` calls live in a thin shell around it. The plan function is what gets tested.

## Considered Options

- **One `update` command that bumps and syncs right away** - a second machine after `git pull` and the automation from stage 3 (R3.2) need sync alone, so the split would appear anyway.
- **Direct script without an extracted plan** - the comparison of three states and the workaround from ADR 0002 (`uninstall` + `install` when only the `sha` changes) stay untested.
- **Seams on the git remote and the Claude Code CLI with in-memory adapters** - an adapter that exists only for tests is a hypothetical seam; a pure function gives the same test surface without fakes.

## Consequences

- A change preview (dry run) is printing the plan without executing it.
- The I/O shell has no automated tests; we check it by hand on a real machine.
- Sync is the starting point for reconciling projects in stage 2 (R2.2).
