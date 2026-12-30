import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { cruise } from "dependency-cruiser";
import { ESLint } from "eslint";
import tseslint from "typescript-eslint";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ARCHITECTURE } from "../../architecture.mjs";
import { qualityConfig } from "../quality.mjs";
import {
  CANARY_ARCHITECTURE,
  DEPENDENCY_CRUISER_CANARIES,
  ESLINT_CANARIES,
  TARGETS,
} from "./canaries.mjs";
import { dependencyCruiserConfig } from "./dependency-cruiser.mjs";
import { boundaryConfig } from "./eslint.mjs";
import { allowedPlaces, sourceRoot } from "./places.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const TYPED_LINT_TIMEOUT = 60_000;
const TSCONFIG = JSON.stringify({
  compilerOptions: {
    strict: true,
    target: "esnext",
    module: "nodenext",
    allowImportingTsExtensions: true,
    noEmit: true,
    types: [],
  },
});

const temporaryRoots = [];

function writeTree(files) {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "architecture-")));
  temporaryRoots.push(root);
  const all = { "tsconfig.json": TSCONFIG, "package.json": '{"type":"module"}', ...files };
  for (const [file, code] of Object.entries(all)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), code);
  }
  return root;
}

afterAll(() => {
  for (const root of temporaryRoots) {
    rmSync(root, { recursive: true, force: true });
  }
});

const allowedOf = ({ path: file, code, allowed }) => ({ path: file, code, ...allowed });

describe("ESLint canaries", () => {
  let root;
  let eslint;

  beforeAll(() => {
    const planted = ESLINT_CANARIES.flatMap((canary) => [canary.path, allowedOf(canary).path]);
    root = writeTree({
      ...Object.fromEntries(planted.map((file) => [file, "export {};\n"])),
      "loose/file.ts": "export {};\n",
      ...TARGETS,
    });
    eslint = new ESLint({
      cwd: root,
      overrideConfigFile: true,
      overrideConfig: [
        {
          files: ["**/*.ts"],
          languageOptions: {
            parser: tseslint.parser,
            parserOptions: {
              projectService: true,
              tsconfigRootDir: root,
              // With CI=true the parser reads each file once and then ignores planted code.
              disallowAutomaticSingleRunInference: true,
            },
          },
        },
        ...boundaryConfig(CANARY_ARCHITECTURE),
        ...qualityConfig(CANARY_ARCHITECTURE),
      ],
    });
  });

  async function reportedRules({ path: file, code }) {
    const [result] = await eslint.lintText(code, { filePath: path.join(root, file) });
    expect(result.messages.filter(({ fatal }) => fatal)).toEqual([]);
    return result.messages.map(({ ruleId }) => ruleId);
  }

  it.each(ESLINT_CANARIES)(
    "$rule reports: $title",
    { timeout: TYPED_LINT_TIMEOUT },
    async (canary) => {
      expect(await reportedRules(canary)).toContain(canary.rule);
    },
  );

  it.each(ESLINT_CANARIES)(
    "$rule allows the twin: $title",
    { timeout: TYPED_LINT_TIMEOUT },
    async (canary) => {
      expect(await reportedRules(allowedOf(canary))).not.toContain(canary.rule);
    },
  );

  it("lets a repository without a workspace import its own files", async () => {
    const units = { ".": { layout: "flat", dependsOn: [], dataModules: [] } };
    const cwd = writeTree({ "src/main.js": "export {};\n", "src/greeting.js": "export {};\n" });
    const flat = new ESLint({
      cwd,
      overrideConfigFile: true,
      overrideConfig: boundaryConfig({ units, domains: {} }),
    });
    const [result] = await flat.lintText('import "./greeting.js";\n', {
      filePath: path.join(cwd, "src/main.js"),
    });
    expect(result.messages).toEqual([]);
  });

  it("covers each rule", () => {
    const blocks = [...boundaryConfig(CANARY_ARCHITECTURE), ...qualityConfig(CANARY_ARCHITECTURE)];
    const rules = new Set(blocks.flatMap((block) => Object.keys(block.rules)));
    const covered = new Set(ESLINT_CANARIES.map(({ rule }) => rule));
    expect([...rules].filter((rule) => !covered.has(rule))).toEqual([]);
  });
});

describe("dependency-cruiser canaries", () => {
  const { forbidden, options } = dependencyCruiserConfig(CANARY_ARCHITECTURE);

  async function violatedRules(files) {
    const { output } = await cruise(
      [...new Set(Object.keys(files).map((file) => file.split("/")[0]))],
      {
        ...options,
        ruleSet: { forbidden },
        validate: true,
        baseDir: writeTree(files),
      },
    );
    return output.summary.violations.map(({ rule }) => rule.name);
  }

  it.each(DEPENDENCY_CRUISER_CANARIES)("$rule", async ({ rule, files, allowedFiles }) => {
    expect(await violatedRules(files)).toContain(rule);
    expect(await violatedRules(allowedFiles)).not.toContain(rule);
  });

  it("covers each rule", () => {
    const covered = new Set(DEPENDENCY_CRUISER_CANARIES.map(({ rule }) => rule));
    expect(forbidden.map(({ name }) => name).filter((name) => !covered.has(name))).toEqual([]);
  });
});

function filesUnder(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)))
    .map((file) => file.split(path.sep).join("/"));
}

function isInCycle(domain, domains) {
  const reached = new Set();
  const queue = [...domains[domain].dependsOn];
  for (const next of queue) {
    if (!reached.has(next)) {
      reached.add(next);
      queue.push(...domains[next].dependsOn);
    }
  }
  return reached.has(domain);
}

describe("architecture.mjs", () => {
  const { units, domains, standard } = ARCHITECTURE;

  it("names only domains and packages that it declares", () => {
    const missingDomains = Object.values(domains)
      .flatMap(({ dependsOn }) => dependsOn)
      .filter((name) => !(name in domains));
    const missingUnits = Object.values(units)
      .flatMap(({ dependsOn }) => dependsOn)
      .filter((name) => !name.startsWith("packages/") || !(name in units));
    expect([...missingDomains, ...missingUnits]).toEqual([]);
  });

  it("has no cycle between domains", () => {
    expect(Object.keys(domains).filter((domain) => isInCycle(domain, domains))).toEqual([]);
  });

  it("gives each kind of data one owner", () => {
    const owned = Object.values(domains).flatMap(({ owns }) => owns);
    expect(owned.filter((name, index) => owned.indexOf(name) !== index)).toEqual([]);
  });

  it.each(Object.entries(units))("each file of %s is in a known place", (unit, { layout }) => {
    const places = allowedPlaces(layout, Object.keys(domains));
    const misplaced = filesUnder(path.join(ROOT, sourceRoot(unit))).filter(
      (file) => !places.some((place) => place.test(file)),
    );
    expect(misplaced).toEqual([]);
  });

  const PLANTED_FILES = [
    { file: "shared/planted.ts", blocks: ["architecture/boundaries", "quality/source"] },
    { file: "shared/planted.test.ts", blocks: ["architecture/test-boundaries", "testing/tests"] },
  ];

  it.each(
    Object.keys(units).flatMap((unit) => PLANTED_FILES.map((planted) => ({ unit, ...planted }))),
  )("the real ESLint config checks $unit, $file", async ({ unit, file, blocks }) => {
    const eslint = new ESLint({ cwd: ROOT });
    const config = await eslint.calculateConfigForFile(path.join(ROOT, sourceRoot(unit), file));
    const expected = [...boundaryConfig(ARCHITECTURE), ...qualityConfig(ARCHITECTURE)]
      .filter(({ name }) => blocks.includes(name))
      .flatMap(({ rules }) => Object.entries(rules))
      .filter(([, setting]) => setting !== "off")
      .map(([rule]) => rule);
    expect(expected.filter((rule) => config.rules[rule]?.[0] !== 2)).toEqual([]);
    expect(config.linterOptions.noInlineConfig).toBe(true);
  });

  it("matches the version of the rules for agents in AGENTS.md", () => {
    const agents = readFileSync(path.join(ROOT, "AGENTS.md"), "utf8");
    expect(agents.match(/<!-- architecture:start v\d+ -->/g)).toEqual([
      `<!-- architecture:start v${standard} -->`,
    ]);
    expect(agents.match(/<!-- architecture:end -->/g)).toHaveLength(1);
  });
});
