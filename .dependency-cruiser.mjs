// dependency-cruiser owns every rule about imports between files (ADR 0006).
// Rules that can be judged inside one file live in biome.jsonc.
//
// It only sees JS imports. A path to another skill written in SKILL.md, a shell
// script or a Python script is out of its reach.

const SKILL = "^src/plugins/([^/]+)/skills/([^/]+)/";
const PLUGIN = "^src/plugins/([^/]+)/";
// Node tests are *.test.mjs, Deno tests are *.test.deno.mjs (so `node --test` globs skip them).
const TEST = "\\.test(\\.deno)?\\.(mjs|ts)$";
// The CLI of BDK: domains with a facade, slices inside them, layers inside a slice (its ADR 0004).
const BDK = "^src/plugins/experimental-development-kit/src/";
const BDK_VENDOR = "^src/plugins/experimental-development-kit/vendor/";
const BDK_DOMAIN = `${BDK}domains/([^/]+)/`;
const BDK_SLICE = `${BDK_DOMAIN}slices/([^/]+)/`;
// Each layer and what it may import inside its own slice.
const BDK_LAYERS = {
  commands: ["use-cases", "render", "model"],
  "use-cases": ["store", "model"],
  render: ["model"],
  store: ["model"],
  model: ["model"],
};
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
        "Make it a *.deno.mjs script, or in BDK add it to vendor/ with `pnpm vendor`.",
      severity: "error",
      // The types in vendor/ do point to node_modules: only the type checker reads them.
      from: { path: "^src/", pathNot: [DENO_SCRIPT, "/vendor/[^/]+\\.d\\.mts$"] },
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
      name: "bdk-domain-through-its-facade",
      comment:
        "Outside a domain only its facade.ts may be imported, also by main.ts, so its inside can " +
        "change freely (ADR 0004 of experimental-development-kit).",
      severity: "error",
      from: { path: BDK, pathNot: [BDK_DOMAIN, TEST] },
      to: { path: BDK_DOMAIN, pathNot: `${BDK_DOMAIN}facade\\.ts$` },
    },
    {
      name: "bdk-domain-to-domain-through-facade",
      comment: "The same rule between two domains.",
      severity: "error",
      from: { path: BDK_DOMAIN, pathNot: TEST },
      to: { path: BDK_DOMAIN, pathNot: [`${BDK}domains/$1/`, `${BDK_DOMAIN}facade\\.ts$`] },
    },
    {
      name: "bdk-facade-is-a-contract",
      comment:
        "A facade defines its own types and functions. A re-export would let the types of the " +
        "inside out, and then a change inside reaches the other domains.",
      severity: "error",
      from: { path: `${BDK_DOMAIN}facade\\.ts$` },
      to: { dependencyTypes: ["export"] },
    },
    {
      name: "bdk-inside-not-to-own-facade",
      comment: "A facade is for the others; the inside of a domain calls its own files.",
      severity: "error",
      from: { path: `${BDK_DOMAIN}slices/`, pathNot: TEST },
      to: { path: `${BDK}domains/$1/facade\\.ts$` },
    },
    {
      name: "bdk-note-knows-no-domain",
      comment: "Domains depend one way, hooks -> note: a note does not know who records it.",
      severity: "error",
      from: { path: `${BDK}domains/note/` },
      to: { path: BDK_DOMAIN, pathNot: `${BDK}domains/note/` },
    },
    {
      name: "bdk-settings-knows-no-domain",
      comment: "Settings are read by the others, so this domain depends on none of them.",
      severity: "error",
      from: { path: `${BDK}domains/settings/` },
      to: { path: BDK_DOMAIN, pathNot: `${BDK}domains/settings/` },
    },
    {
      name: "bdk-slice-knows-no-slice",
      comment: "A slice is one concept with all its layers; slices of a domain stay independent.",
      severity: "error",
      from: { path: BDK_SLICE, pathNot: TEST },
      to: { path: `${BDK}domains/$1/slices/`, pathNot: `${BDK}domains/$1/slices/$2/` },
    },
    {
      name: "bdk-shared-knows-no-domain",
      comment: "shared/ holds the operating system and the frame of the CLI, nothing of a domain.",
      severity: "error",
      from: { path: `${BDK}shared/` },
      to: { path: BDK, pathNot: `${BDK}shared/` },
    },
    {
      name: "bdk-os-only-in-shared",
      comment: "Domains reach files and processes through shared/, so the rest is plain logic.",
      severity: "error",
      from: { path: BDK, pathNot: [`${BDK}shared/`, TEST] },
      to: { path: "^(node:)?(fs|child_process|os|net|https?)(/|$)" },
    },
    ...Object.entries(BDK_LAYERS).map(([layer, allowed]) => ({
      name: `bdk-layer-${layer}`,
      comment: `Layers point one way: ${layer}/ imports ${allowed.join(", ")} of its own slice.`,
      severity: "error",
      from: { path: `${BDK_SLICE}${layer}/`, pathNot: TEST },
      to: {
        path: `${BDK}domains/$1/slices/$2/`,
        pathNot: `${BDK}domains/$1/slices/$2/(${allowed.join("|")})/`,
      },
    })),
    {
      name: "bdk-model-is-pure",
      comment:
        "The model holds types and rules, so tests need no fakes. The libraries in vendor/ " +
        "compute only, so it may use them.",
      severity: "error",
      from: { path: `${BDK_SLICE}model/`, pathNot: TEST },
      to: { pathNot: [`${BDK_SLICE}model/`, BDK_VENDOR] },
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
    // Sees `import type` too. TypeScript stays below 7 because dependency-cruiser cannot load 7.0
    // and then skips every .ts file without a word.
    tsPreCompilationDeps: true,
    // The template of create-javascript-repository is content that the skill copies into another
    // repository: its imports resolve there, and its own canaries check them.
    exclude: { path: "(^|/)tmp/|/create-javascript-repository/references/template/" },
  },
};
