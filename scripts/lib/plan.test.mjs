import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { applyBump, pinsOf, planBump, planSync, reachableFrom } from "./plan.mjs";

const A = "a".repeat(40);
const B = "b".repeat(40);
const C = "c".repeat(40);

const marketplace = {
  name: "agent-home",
  plugins: [
    { name: "own", source: "./src/plugins/own" },
    { name: "home", source: "./src/kits/home" },
    { name: "gh", source: { source: "github", repo: "o/gh", ref: "main", sha: A } },
    {
      name: "sub",
      source: { source: "git-subdir", url: "https://x/m.git", path: "p", ref: "v1", sha: B },
    },
  ],
};

describe("pinsOf", () => {
  test("lists remote entries only, with a clone URL", () => {
    assert.deepEqual(pinsOf(marketplace), [
      { name: "gh", url: "https://github.com/o/gh.git", ref: "main", sha: A },
      { name: "sub", url: "https://x/m.git", ref: "v1", sha: B },
    ]);
  });
});

describe("planBump", () => {
  const pins = pinsOf(marketplace);

  test("bumps a pin whose ref moved and skips one that did not", () => {
    assert.deepEqual(planBump(pins, { gh: C, sub: B }), [
      { action: "bump", name: "gh", ref: "main", from: A, to: C },
    ]);
  });

  test("reports a ref that no longer exists upstream", () => {
    assert.deepEqual(planBump(pins, { gh: A }), [
      { action: "missing-ref", name: "sub", ref: "v1" },
    ]);
  });

  test("applyBump writes only the bumped sha and keeps the rest of the entry", () => {
    const bumped = applyBump(marketplace, planBump(pins, { gh: C, sub: B }));
    assert.deepEqual(bumped.plugins[2].source, {
      source: "github",
      repo: "o/gh",
      ref: "main",
      sha: C,
    });
    assert.deepEqual(bumped.plugins[3], marketplace.plugins[3]);
    assert.equal(marketplace.plugins[2].source.sha, A, "input untouched");
  });
});

describe("reachableFrom", () => {
  test("follows kits transitively and tolerates cycles", () => {
    const seen = reachableFrom("home", { home: ["kit"], kit: ["a", "home"], a: [] });
    assert.deepEqual([...seen].sort(), ["a", "home", "kit"]);
  });
});

describe("planSync", () => {
  const pins = pinsOf(marketplace);
  const dependencies = { home: ["kit"], kit: ["own", "gh", "sub"] };
  const synced = { home: null, kit: null, own: null, gh: A, sub: B };

  test("installs only the global kit on a fresh machine", () => {
    assert.deepEqual(planSync({ pins, dependencies, installed: {} }), [
      { action: "install", name: "home" },
    ]);
  });

  test("does nothing when the machine matches the repo", () => {
    assert.deepEqual(planSync({ pins, dependencies, installed: synced }), []);
  });

  test("reinstalls an external plugin whose installed commit differs from its pin", () => {
    assert.deepEqual(planSync({ pins, dependencies, installed: { ...synced, gh: C } }), [
      { action: "reinstall", name: "gh", from: C, to: A },
    ]);
  });

  test("never reinstalls an own plugin: it is read in place", () => {
    assert.deepEqual(planSync({ pins, dependencies, installed: { ...synced, own: C } }), []);
  });

  test("installs a plugin a kit gained and uninstalls one no kit lists", () => {
    const { sub: _, ...withoutSub } = synced;
    const installed = { ...withoutSub, old: C };
    assert.deepEqual(planSync({ pins, dependencies, installed }), [
      { action: "install", name: "sub" },
      { action: "uninstall", name: "old" },
    ]);
  });
});
