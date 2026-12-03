// Reading and writing this repo's marketplace and kit manifests, shared by bump and sync.
import { readFileSync, writeFileSync } from "node:fs";

export const REPO_ROOT = new URL("../../", import.meta.url);
export const MARKETPLACE_NAME = "agent-home";
const MARKETPLACE_FILE = new URL(".claude-plugin/marketplace.json", REPO_ROOT);

export function readMarketplace() {
  return JSON.parse(readFileSync(MARKETPLACE_FILE, "utf8"));
}

/** Same layout Biome keeps: two-space indent and a trailing newline. */
export function writeMarketplace(marketplace) {
  writeFileSync(MARKETPLACE_FILE, `${JSON.stringify(marketplace, null, 2)}\n`);
}

/** Plugin name -> `dependencies` of every entry with a source inside this repo (kits). */
export function dependenciesOf(marketplace) {
  return Object.fromEntries(
    marketplace.plugins
      .filter((entry) => typeof entry.source === "string")
      .map(({ name, source }) => {
        const manifest = new URL(`${source}/.claude-plugin/plugin.json`, REPO_ROOT);
        return [name, JSON.parse(readFileSync(manifest, "utf8")).dependencies ?? []];
      }),
  );
}
