// The one list of units and domains. ESLint, dependency-cruiser and the boundary tests read it.
// A new domain, dependency or unit is an architecture change: the owner of the repository approves it.

/** @type {import("./tooling/boundaries/places.mjs").Architecture} */
export const ARCHITECTURE = {
  // Version of the create-javascript-repository standard this repository follows.
  standard: 1,
  units: {
    "apps/api": {
      layout: "backend",
      dependsOn: ["packages/contract"],
      dataModules: ["node:fs"],
    },
    "apps/web": { layout: "frontend", dependsOn: ["packages/contract"], dataModules: [] },
    "packages/contract": { layout: "flat", dependsOn: [], dataModules: [], externals: ["zod"] },
  },
  domains: {
    billing: { dependsOn: ["people"], owns: ["invoices"] },
    people: { dependsOn: [], owns: ["users"] },
  },
};
