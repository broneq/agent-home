// skill-check (bdk-skill-kit) for own plugins only. Targets come from the marketplace
// entries with a relative ./src/plugins/<plugin> source (PRD R1.1); external plugins
// are entries with a remote source and have no files here. A plugin directory without
// an entry would never reach a machine, so it fails the check instead of being skipped.
import { existsSync, readdirSync, readFileSync } from "node:fs";

const OWN_SOURCE = /^\.\/src\/plugins\/([^/]+)$/;

const marketplace = JSON.parse(
  readFileSync(new URL("./.claude-plugin/marketplace.json", import.meta.url), "utf8"),
);
const listed = marketplace.plugins
  .map((entry) => (typeof entry.source === "string" ? OWN_SOURCE.exec(entry.source)?.[1] : null))
  .filter((name) => name != null);

const unlisted = readdirSync(new URL("./src/plugins", import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !listed.includes(entry.name))
  .map((entry) => `src/plugins/${entry.name}`);
if (unlisted.length > 0) {
  throw new Error(`No marketplace.json entry for: ${unlisted.join(", ")}`);
}

const dirs = listed
  .map((name) => `src/plugins/${name}/skills`)
  .filter((dir) => existsSync(new URL(`./${dir}`, import.meta.url)));

export default {
  targets: dirs.length > 0 ? [{ kind: "skills", dirs }] : [],
  rules: {
    "description-front-loaded": "error",
    "reasoning-prompts": "error",
    // evals/ holds skill-creator's evals.json; tests sit next to their script.
    layout: ["error", { allowed: ["references", "scripts", "evals"] }],
    // Off until bdk-skill-kit releases an ignore option for evals/** and **/*.test.mjs.
    "unused-files": "off",
    // Default list minus bare "gemini": nanobanana drives the Gemini web app (a
    // product, not the model behind a skill). Gemini model IDs still match.
    "model-names": [
      "error",
      {
        names: [
          "haiku",
          "sonnet",
          "opus",
          "fable",
          "gpt-[0-9][a-z0-9.-]*",
          "gemini-[0-9][a-z0-9.-]*",
        ],
      },
    ],
  },
};
