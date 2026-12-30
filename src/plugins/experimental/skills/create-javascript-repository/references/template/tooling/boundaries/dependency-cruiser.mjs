// Whole-graph rules, which ESLint cannot see from one import. One-edge rules are in eslint.mjs.
import { E2E_FOLDER, sourceRoot, unitsWithLayout } from "./places.mjs";

const TEST = `\\.test\\.[cm]?[jt]sx?$|(^|/)testing/|^${E2E_FOLDER}/`;

const escapePattern = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const BASE_RULES = [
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
    from: {
      orphan: true,
      pathNot: [
        "^[^/]+$",
        "\\.d\\.ts$",
        "/[^/]+\\.config\\.[cm]?[jt]s$",
        "/src/app/",
        "(^|/)src/index\\.[jt]s$",
      ],
    },
    to: {},
  },
  {
    name: "not-to-test",
    comment: "A test uses the code; no code depends on a test or on a testing/ folder.",
    severity: "error",
    from: { pathNot: TEST },
    to: { path: TEST },
  },
  {
    name: "not-to-unresolvable",
    comment: "With pnpm this also catches a package that package.json does not declare.",
    severity: "error",
    from: {},
    to: { couldNotResolve: true },
  },
];

function modelRules(architecture) {
  return unitsWithLayout(architecture, "backend")
    .filter((unit) => architecture.units[unit].dataModules.length > 0)
    .map((unit) => {
      const modules = architecture.units[unit].dataModules
        .map((name) => escapePattern(name.replace(/^node:/, "")))
        .join("|");
      return {
        name: `model-reaches-no-data-${unit}`,
        comment:
          "The model is plain logic: it reaches no stored data, also not through another file.",
        severity: "error",
        from: {
          path: `^${escapePattern(sourceRoot(unit))}/domains/[^/]+/slices/[^/]+/model/`,
          pathNot: TEST,
        },
        to: { path: `^(node:)?(${modules})(/|$)|(^|/)node_modules/(${modules})/`, reachable: true },
      };
    });
}

/** @returns {import("dependency-cruiser").IConfiguration} */
export function dependencyCruiserConfig(architecture) {
  return {
    forbidden: [...BASE_RULES, ...modelRules(architecture)],
    options: {
      doNotFollow: { path: "node_modules" },
      exclude: { path: "(^|/)(\\.[^/]+|dist|coverage)/" },
      // Sees `import type` too.
      tsPreCompilationDeps: true,
      enhancedResolveOptions: {
        exportsFields: ["exports"],
        conditionNames: ["import", "types", "node", "default"],
      },
    },
  };
}
