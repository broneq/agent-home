// dependency-cruiser owns every rule about imports between files (ADR 0006).
// Rules that can be judged inside one file live in biome.jsonc.
//
// It only sees JS imports. A path to another skill written in SKILL.md, a shell
// script or a Python script is out of its reach.

const SKILL = "^src/plugins/([^/]+)/skills/([^/]+)/";
const PLUGIN = "^src/plugins/([^/]+)/";
// Node tests are *.test.mjs, Deno tests are *.test.deno.mjs (so `node --test` globs skip them).
const TEST = "\\.test(\\.deno)?\\.mjs$";
// A skill script that needs a third-party library runs under Deno and declares it
// inline (`npm:name@1.2.3`), so it needs no install step and survives being copied.
const DENO_SCRIPT = "\\.deno\\.mjs$";
const NPM_SPECIFIER = "^npm:";
// Exact version, or an exact prerelease (@techstark/opencv-js publishes only
// `x.y.z-release.n`); a range or a dist-tag never matches. Two flat patterns because
// dependency-cruiser rejects a quantifier nested in an optional group as unsafe.
const NPM_SPECIFIER_PINNED = ["@\\d+\\.\\d+\\.\\d+(/|$)", "@\\d+\\.\\d+\\.\\d+-[0-9A-Za-z.]+$"];
const NPM_TYPES = [
  "npm",
  "npm-dev",
  "npm-optional",
  "npm-peer",
  "npm-bundled",
  "npm-no-pkg",
  "npm-unknown",
];

/** @type {import("dependency-cruiser").IConfiguration} */
export default {
  forbidden: [
    {
      name: "skill-stays-in-its-folder",
      comment:
        "A skill is installable on its own (PRD R2.5): it is copied as a folder, so " +
        "an import that leaves the folder breaks after the copy.",
      severity: "error",
      from: { path: SKILL },
      to: { path: "^(src|scripts)/", pathNot: "^src/plugins/$1/skills/$2/" },
    },
    {
      name: "plugin-stays-in-its-folder",
      comment:
        "Claude Code loads and copies a plugin as one directory (ADR 0001): files " +
        "outside it do not travel with it. Shared code between plugins is not supported.",
      severity: "error",
      from: { path: PLUGIN },
      to: { path: "^(src|scripts)/", pathNot: "^src/plugins/$1/" },
    },
    {
      name: "plugin-node-builtins-only",
      comment:
        "Nobody runs an install inside a plugin: Claude Code loads it in place from " +
        "this repo. A Node script there can only use node: builtins. Need a library? " +
        "Make it a *.deno.mjs script.",
      severity: "error",
      from: { path: "^src/", pathNot: DENO_SCRIPT },
      to: { dependencyTypes: NPM_TYPES },
    },
    {
      name: "plugin-no-inline-npm-outside-deno",
      comment: "`npm:` specifiers only resolve under Deno; name the file *.deno.mjs.",
      severity: "error",
      from: { pathNot: DENO_SCRIPT },
      to: { path: NPM_SPECIFIER },
    },
    {
      name: "deno-dependency-pinned",
      comment:
        "A Deno script has no lockfile, so the specifier is the pin: " +
        "`npm:name@1.2.3`, exact version, no range.",
      severity: "error",
      from: { path: DENO_SCRIPT },
      to: { path: NPM_SPECIFIER, pathNot: NPM_SPECIFIER_PINNED },
    },
    {
      name: "deno-script-only-in-plugins",
      comment:
        "Repo scripts run after `pnpm install` and take dependencies from package.json; " +
        "Deno is only for plugin scripts, which cannot.",
      severity: "error",
      from: { path: DENO_SCRIPT, pathNot: "^src/plugins/" },
      to: {},
    },
    {
      name: "repo-scripts-not-to-plugins",
      comment:
        "Repo scripts (bump, sync) work on marketplace.json and the machine, not on " +
        "plugin code; the two change independently.",
      severity: "error",
      from: { path: "^scripts/" },
      to: { path: "^src/" },
    },
    {
      name: "lib-is-a-leaf",
      comment: "scripts/lib is shared code: it must not know its consumers.",
      severity: "error",
      from: { path: "^scripts/lib/" },
      to: { path: "^scripts/", pathNot: "^scripts/lib/" },
    },
    {
      name: "plan-is-pure",
      comment:
        "Plan modules (scripts/lib/plan*.mjs) compute bump and sync from plain data " +
        "(ADR 0005); git, the Claude CLI and files stay in the callers, so the plan is " +
        "what tests cover without fakes. No builtins, no packages, no other modules.",
      severity: "error",
      from: { path: "^scripts/lib/plan[^/]*\\.mjs$", pathNot: TEST },
      to: {},
    },
    {
      name: "lib-needs-two-consumers",
      comment:
        "Code with one consumer is not shared: move it next to that consumer. " +
        "Tests do not count as consumers.",
      severity: "error",
      module: { path: "^scripts/lib/", pathNot: TEST, numberOfDependentsLessThan: 2 },
      from: { pathNot: ["^scripts/lib/", TEST] },
    },
    {
      name: "not-to-test",
      comment: "A test consumes an interface; nothing depends on a test.",
      severity: "error",
      from: { pathNot: TEST },
      to: { path: TEST },
    },
    {
      name: "not-to-unresolvable",
      comment:
        "An import that resolves to nothing fails at runtime. With pnpm this also covers " +
        "packages missing from package.json: they are not linked into node_modules.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true, pathNot: NPM_SPECIFIER },
    },
    {
      name: "no-circular",
      comment: "A cycle means the files are one module pretending to be several.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "no-orphans",
      comment: "A file that imports nothing and is imported by nothing is dead or misplaced.",
      severity: "error",
      from: { orphan: true },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(^|/)tmp/" },
  },
};
