import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";
import { ARCHITECTURE } from "./architecture.mjs";
import { boundaryConfig } from "./tooling/boundaries/eslint.mjs";
import { qualityConfig } from "./tooling/quality.mjs";

export default defineConfig(
  { ignores: ["**/{node_modules,dist,coverage,.next}/**", "**/next-env.d.ts"] },
  js.configs.recommended,
  { files: ["**/*.{js,mjs}"], languageOptions: { globals: globals.node } },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: { "@typescript-eslint/switch-exhaustiveness-check": "error" },
  },
  boundaryConfig(ARCHITECTURE),
  qualityConfig(ARCHITECTURE),
);
