// skill-check (bdk-skill-kit) for own plugins only: every src/plugins/<plugin>/skills
// is a target dir. External plugins are marketplace entries, not files in this repo.
import { existsSync, readdirSync } from "node:fs";

const dirs = readdirSync(new URL("./src/plugins", import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => `src/plugins/${entry.name}/skills`)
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
