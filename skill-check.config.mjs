// skill-check (bdk-skill-kit) for own plugins only. Targets come from the marketplace
// entries with a relative ./src/plugins/<plugin> source; external plugins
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

// One target per kind that has files: skill-check rejects a directory that does not exist.
const targets = ["skills", "agents"]
  .map((kind) => ({
    kind,
    dirs: listed
      .map((name) => `src/plugins/${name}/${kind}`)
      .filter((dir) => existsSync(new URL(`./${dir}`, import.meta.url))),
  }))
  .filter(({ dirs }) => dirs.length > 0);

export default {
  targets,
  rules: {
    "description-front-loaded": "error",
    "reasoning-prompts": "error",
    // Without a model an agent runs on the session's model, whatever it costs.
    "require-model": "error",
    // evals/ holds skill-creator's evals.json; tests sit next to their script.
    layout: ["error", { allowed: ["references", "scripts", "evals"] }],
    // Files beside a skill that are not for the model: evals, tests, test data.
    "unused-files": [
      "error",
      {
        ignore: [
          "evals/**",
          "**/*.test.mjs",
          "**/*.test.deno.mjs",
          "**/testdata/**",
          // `tracker` picks one of these by a setting and lists none, so a new one needs no edit.
          "references/trackers/**",
        ],
      },
    ],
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
