#!/usr/bin/env node
// Bump (ADR 0005): moves the pins of external plugins to the commit their tracked
// ref points to now. Changes only marketplace.json; the machine is sync's job.
//
//   pnpm bump [--dry-run] [plugin...]
//
// Without plugin names every pin is checked. Review the diff and commit it, then
// run `pnpm sync` to install the new commits.
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { readMarketplace, writeMarketplace } from "./lib/marketplace.mjs";
import { applyBump, pinsOf, planBump } from "./lib/plan.mjs";
import { printPlan } from "./lib/print-plan.mjs";

/** The commit a branch or tag points to (a tag peeled to its commit), or undefined. */
function resolveRef({ url, ref }) {
  const out = execFileSync(
    "git",
    ["ls-remote", url, `refs/heads/${ref}`, `refs/tags/${ref}`, `refs/tags/${ref}^{}`],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
  const refs = new Map(
    out
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((line) => line.split("\t").reverse()),
  );
  return (
    refs.get(`refs/tags/${ref}^{}`) ?? refs.get(`refs/tags/${ref}`) ?? refs.get(`refs/heads/${ref}`)
  );
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { "dry-run": { type: "boolean" } },
  });
  const marketplace = readMarketplace();
  const all = pinsOf(marketplace);
  const unknown = positionals.filter((name) => !all.some((pin) => pin.name === name));
  if (unknown.length > 0) throw new Error(`not an external plugin: ${unknown.join(", ")}`);
  const pins = positionals.length > 0 ? all.filter((pin) => positionals.includes(pin.name)) : all;

  const upstream = {};
  for (const pin of pins) {
    const sha = resolveRef(pin);
    if (sha) upstream[pin.name] = sha;
  }
  const plan = planBump(pins, upstream);
  printPlan(plan, "All pins are at the head of their refs.");
  if (plan.some((step) => step.action === "missing-ref")) process.exitCode = 1;
  if (values["dry-run"] || !plan.some((step) => step.action === "bump")) return;
  writeMarketplace(applyBump(marketplace, plan));
  console.log("\nmarketplace.json updated: review `git diff`, commit, then `pnpm sync`.");
}

main();
