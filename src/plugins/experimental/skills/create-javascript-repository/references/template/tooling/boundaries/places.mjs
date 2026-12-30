/**
 * @typedef {object} Unit One application or package.
 * @property {"backend" | "frontend" | "flat"} layout
 * @property {string[]} dependsOn Package units it may import.
 * @property {string[]} dataModules Modules that reach stored data: a database driver, an ORM, `node:fs`.
 * @property {string[]} [externals] The only external modules it may import. Absent: any.
 *
 * @typedef {object} Domain
 * @property {string[]} dependsOn Domains whose entry file it may import.
 * @property {string[]} owns Data that only this domain reads and writes.
 *
 * @typedef {object} Architecture
 * @property {number} standard
 * @property {Record<string, Unit>} units Path of the unit, or "." for a repository without a workspace.
 * @property {Record<string, Domain>} domains
 */

/** Each layer of a backend slice and the layers of the same slice it may import. */
export const BACKEND_LAYERS = {
  commands: ["use-cases", "render", "model"],
  http: ["use-cases", "model"],
  jobs: ["use-cases", "model"],
  "use-cases": ["store", "model"],
  render: ["model"],
  store: ["model"],
  model: [],
};

/** Each layer of a frontend domain and the layers of the same domain it may import. */
export const FRONTEND_LAYERS = {
  pages: ["components", "hooks", "data"],
  hooks: ["data"],
  components: [],
  data: [],
};

/** What a slice shows to the other slices of its domain, and what a facade is built from. */
export const LAYERS_OPEN_TO_ENTRY = ["use-cases", "commands", "http", "jobs"];

export const TEST_FILES = ["**/*.test.*", "**/testing/**"];

/** Browser tests of the running system. They belong to no unit. */
export const E2E_FOLDER = "e2e";

export function sourceRoot(unit) {
  return unit === "." ? "src" : `${unit}/src`;
}

export function unitsWithLayout(architecture, layout) {
  return Object.keys(architecture.units).filter(
    (unit) => architecture.units[unit].layout === layout,
  );
}

/** Path patterns, relative to the source root, of every place where a file may be. */
export function allowedPlaces(layout, domains) {
  const names = domains.join("|");
  const shared = /^shared\//;
  const root = /^[^/]+$/;
  // Next.js keeps its routes there.
  const router = /^app\//;
  if (layout === "flat") {
    return [/./];
  }
  if (domains.length === 0) {
    return [shared, root, router];
  }
  if (layout === "frontend") {
    const layers = Object.keys(FRONTEND_LAYERS).join("|");
    return [
      shared,
      root,
      router,
      new RegExp(`^domains/(${names})/(public\\.ts$|(${layers}|testing)/)`),
    ];
  }
  const layers = Object.keys(BACKEND_LAYERS).join("|");
  return [
    shared,
    root,
    router,
    new RegExp(`^domains/(${names})/facade(\\.test)?\\.[jt]s$`),
    new RegExp(`^domains/(${names})/testing/`),
    new RegExp(`^domains/(${names})/slices/[^/]+/(entry\\.[jt]s$|(${layers})/)`),
  ];
}
