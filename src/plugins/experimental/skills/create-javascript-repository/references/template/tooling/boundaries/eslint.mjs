// One-edge import rules: which file may import which. Whole-graph rules are in dependency-cruiser.mjs.
import boundaries from "eslint-plugin-boundaries";
import {
  BACKEND_LAYERS,
  FRONTEND_LAYERS,
  LAYERS_OPEN_TO_ENTRY,
  sourceRoot,
  TEST_FILES,
} from "./places.mjs";

const SAME_SLICE = { slice: "{{ from.element.captured.slice }}" };
const FACADE = "facade.{ts,js}";
const ENTRY = "entry.{ts,js}";
const PUBLIC = "public.ts";
const SOURCE = "**/*.{ts,tsx,js,jsx,mjs}";

const DIRECTION_MESSAGE =
  "'{{from.element.type}}' may not import '{{to.element.type}}'. Move the code to the layer or domain that may, see architecture.mjs and AGENTS.md.";
const DATA_MESSAGE =
  "Only store/ (backend), data/ (frontend) and shared/ import '{{to.module.source}}'. Call them instead.";
const EXTERNALS_MESSAGE =
  "'{{from.element.type}}' may not import '{{to.module.source}}'. Its allowed modules are in architecture.mjs.";

// A type that starts with a dot matches no `**` selector, so the unit "." gets a name.
const nameOf = (unit) => (unit === "." ? "repository" : unit);
const rootOf = (unit) => `${nameOf(unit)}#root`;
const sharedOf = (unit) => `${nameOf(unit)}#shared`;
const domainOf = (unit, domain) => `${nameOf(unit)}#${domain}`;
const sliceOf = (unit, domain) => `${nameOf(unit)}#${domain}/slice`;
const layerOf = (unit, domain, layer) => `${nameOf(unit)}#${domain}/${layer}`;

const from = (...type) => ({ element: { type } });
const allowElement = (source, element) => ({ from: source, allow: { to: { element } } });

function backendElements(unit, domains) {
  const root = sourceRoot(unit);
  return domains.flatMap((domain) => [
    ...Object.keys(BACKEND_LAYERS).map((layer) => ({
      type: layerOf(unit, domain, layer),
      pattern: `${root}/domains/${domain}/slices/*/${layer}`,
      capture: ["slice"],
    })),
    {
      type: sliceOf(unit, domain),
      pattern: `${root}/domains/${domain}/slices/*`,
      capture: ["slice"],
    },
    { type: domainOf(unit, domain), pattern: `${root}/domains/${domain}` },
  ]);
}

function frontendElements(unit, domains) {
  const root = sourceRoot(unit);
  return domains.flatMap((domain) => [
    ...Object.keys(FRONTEND_LAYERS).map((layer) => ({
      type: layerOf(unit, domain, layer),
      pattern: `${root}/domains/${domain}/${layer}`,
    })),
    { type: domainOf(unit, domain), pattern: `${root}/domains/${domain}` },
  ]);
}

const INNER_ELEMENTS = {
  backend: backendElements,
  frontend: frontendElements,
  flat: () => [],
};

/** The most specific pattern comes first: a file belongs to the first element that matches it. */
function elementsOf(unit, layout, domains) {
  return [
    ...INNER_ELEMENTS[layout](unit, domains),
    { type: sharedOf(unit), pattern: `${sourceRoot(unit)}/shared` },
    { type: rootOf(unit), pattern: sourceRoot(unit) },
  ];
}

function backendPolicies(unit, domain, dependsOn) {
  const layer = (name) => layerOf(unit, domain, name);
  const slice = sliceOf(unit, domain);
  const useCases = from(layer("use-cases"));
  return [
    allowElement(from(rootOf(unit)), { type: domainOf(unit, domain), fileInternalPath: FACADE }),
    allowElement(from(domainOf(unit, domain)), { type: [slice], fileInternalPath: ENTRY }),
    allowElement(from(slice), {
      type: LAYERS_OPEN_TO_ENTRY.map(layer),
      captured: SAME_SLICE,
    }),
    ...Object.entries(BACKEND_LAYERS)
      .filter(([, targets]) => targets.length > 0)
      .map(([name, targets]) =>
        allowElement(from(layer(name)), { type: targets.map(layer), captured: SAME_SLICE }),
      ),
    allowElement(useCases, { type: slice, fileInternalPath: ENTRY }),
    ...dependsOn.map((other) =>
      allowElement(useCases, { type: domainOf(unit, other), fileInternalPath: FACADE }),
    ),
    allowElement(from(domainOf(unit, domain), ...layersExceptModel(layer)), {
      type: sharedOf(unit),
    }),
  ];
}

function layersExceptModel(layer) {
  return Object.keys(BACKEND_LAYERS)
    .filter((name) => name !== "model")
    .map(layer);
}

function frontendPolicies(unit, domain, dependsOn) {
  const layer = (name) => layerOf(unit, domain, name);
  const layers = Object.keys(FRONTEND_LAYERS).map(layer);
  return [
    allowElement(from(rootOf(unit)), { type: domainOf(unit, domain), fileInternalPath: PUBLIC }),
    allowElement(from(domainOf(unit, domain)), { type: layers }),
    ...Object.entries(FRONTEND_LAYERS)
      .filter(([, targets]) => targets.length > 0)
      .map(([name, targets]) => allowElement(from(layer(name)), { type: targets.map(layer) })),
    ...dependsOn.map((other) =>
      allowElement(from(layer("pages"), layer("hooks")), {
        type: domainOf(unit, other),
        fileInternalPath: PUBLIC,
      }),
    ),
    allowElement(from(...layers), { type: sharedOf(unit) }),
  ];
}

const INNER_POLICIES = {
  backend: backendPolicies,
  frontend: frontendPolicies,
  flat: () => [],
};

function moduleSelectors(modules) {
  const names = modules.map((name) => name.replace(/^node:/, ""));
  return [
    {
      to: { module: { origin: "external", source: names.flatMap((name) => [name, `${name}/**`]) } },
    },
    { to: { module: { origin: "core", source: names.flatMap((name) => [name, `node:${name}`]) } } },
  ];
}

function dataPolicies(unit, { layout, dataModules }, domains) {
  if (layout === "flat" || dataModules.length === 0) {
    return [];
  }
  const closedLayers =
    layout === "backend"
      ? Object.keys(BACKEND_LAYERS).filter((name) => name !== "store")
      : Object.keys(FRONTEND_LAYERS).filter((name) => name !== "data");
  const inside = domains.flatMap((domain) => [
    domainOf(unit, domain),
    sliceOf(unit, domain),
    ...closedLayers.map((layer) => layerOf(unit, domain, layer)),
  ]);
  return [
    {
      from: from(rootOf(unit), ...inside),
      disallow: moduleSelectors(dataModules),
      message: DATA_MESSAGE,
    },
  ];
}

function externalsPolicies(unit, { externals }) {
  if (externals === undefined) {
    return [];
  }
  const inUnit = from(rootOf(unit), sharedOf(unit));
  return [
    {
      from: inUnit,
      disallow: [
        { to: { module: { origin: "external" } } },
        { to: { module: { origin: "core" } } },
      ],
      message: EXTERNALS_MESSAGE,
    },
    ...(externals.length === 0 ? [] : [{ from: inUnit, allow: moduleSelectors(externals) }]),
  ];
}

function unitPolicies(unit, definition, domains) {
  // `#**` would miss the layers, because their type has a slash.
  const everywhere = from(`${nameOf(unit)}#*`, `${nameOf(unit)}#*/*`);
  return [
    allowElement(from(rootOf(unit)), { type: sharedOf(unit) }),
    ...definition.dependsOn.map((pkg) => allowElement(everywhere, { type: rootOf(pkg) })),
    ...Object.entries(domains).flatMap(([domain, { dependsOn }]) =>
      INNER_POLICIES[definition.layout](unit, domain, dependsOn),
    ),
    ...dataPolicies(unit, definition, Object.keys(domains)),
    ...externalsPolicies(unit, definition),
  ];
}

const ALLOW_MODULES = {
  from: { element: { type: "**" } },
  allow: { to: { module: { origin: ["external", "core"] } } },
};
const ALLOW_SAME_ELEMENT = {
  from: { element: { type: "**" } },
  allow: { dependency: { relationship: { to: "internal" } } },
};

/** The last matching policy wins, so the bans on modules come after `ALLOW_MODULES`. */
export function boundaryConfig({ units, domains }) {
  const entries = Object.entries(units);
  return {
    name: "architecture/boundaries",
    files: Object.keys(units).map((unit) => `${sourceRoot(unit)}/${SOURCE}`),
    ignores: TEST_FILES,
    plugins: { boundaries },
    settings: {
      "boundaries/elements": entries.flatMap(([unit, { layout }]) =>
        elementsOf(unit, layout, Object.keys(domains)),
      ),
      "import/resolver": { typescript: true },
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          message: DIRECTION_MESSAGE,
          checkAllOrigins: true,
          checkInternals: true,
          policies: [
            ALLOW_MODULES,
            ALLOW_SAME_ELEMENT,
            ...entries.flatMap(([unit, definition]) => unitPolicies(unit, definition, domains)),
          ],
        },
      ],
      "boundaries/no-unknown-dependencies": "error",
    },
  };
}
