#!/usr/bin/env node
// Sync (ADR 0005): brings this machine to the state in the repo. Never changes pins.
//
//   pnpm sync [--dry-run]
//
// Reads the installed state of `CLAUDE_CONFIG_DIR` (default ~/.claude), so it can
// also be run against an isolated config. The marketplace must already be added:
// `claude plugin marketplace add ~/projects/agent-home` (ADR 0004).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { dependenciesOf, MARKETPLACE_NAME, readMarketplace } from "./lib/marketplace.mjs";
import { pinsOf, planSync } from "./lib/plan.mjs";
import { printPlan } from "./lib/print-plan.mjs";

const CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
const SUFFIX = `@${MARKETPLACE_NAME}`;

/** Plugin name -> installed commit for the user-scope plugins of this marketplace. */
function readInstalled() {
  const file = join(CONFIG_DIR, "plugins/installed_plugins.json");
  if (!existsSync(file)) return {};
  const { plugins } = JSON.parse(readFileSync(file, "utf8"));
  return Object.fromEntries(
    Object.entries(plugins)
      .filter(([id]) => id.endsWith(SUFFIX))
      .flatMap(([id, installs]) => {
        const user = installs.find((install) => install.scope === "user");
        return user ? [[id.slice(0, -SUFFIX.length), user.gitCommitSha ?? null]] : [];
      }),
  );
}

function claude(...args) {
  console.log(`$ claude ${args.join(" ")}`);
  execFileSync("claude", args, { stdio: "inherit" });
}

const RUN = {
  install: (id) => claude("plugin", "install", id),
  reinstall: (id) => {
    claude("plugin", "uninstall", id);
    claude("plugin", "install", id);
  },
  uninstall: (id) => claude("plugin", "uninstall", id),
};

function main() {
  const { values } = parseArgs({ options: { "dry-run": { type: "boolean" } } });
  const marketplace = readMarketplace();
  // Re-read marketplace.json so installs use the pins of the current checkout.
  if (!values["dry-run"]) claude("plugin", "marketplace", "update", MARKETPLACE_NAME);
  const plan = planSync({
    pins: pinsOf(marketplace),
    dependencies: dependenciesOf(marketplace),
    installed: readInstalled(),
  });
  printPlan(plan, "Machine matches the repo.");
  if (values["dry-run"]) return;
  for (const step of plan) RUN[step.action](`${step.name}${SUFFIX}`);
  if (plan.length > 0) console.log("\nRestart Claude Code sessions (or /reload-plugins) to apply.");
}

main();
