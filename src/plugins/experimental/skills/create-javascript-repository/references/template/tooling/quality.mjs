// Limits and naming. A number here changes only with the approval of the owner of the repository.
import sonarjs from "eslint-plugin-sonarjs";
import { sourceRoot, TEST_FILES, unitsWithLayout } from "./boundaries/places.mjs";
import { localRules } from "./rules/plugin.mjs";
import { testingConfig } from "./testing.mjs";

const VAGUE_WORDS = [
  "common",
  "data",
  "handle",
  "helper",
  "helpers",
  "manager",
  "misc",
  "process",
  "util",
  "utils",
];

const sourceOf = (units, extensions) =>
  units.map((unit) => `${sourceRoot(unit)}/**/*.{${extensions}}`);

const lines = (max) => ["error", { max, skipBlankLines: true, skipComments: true }];

export function qualityConfig(architecture) {
  const units = Object.keys(architecture.units);
  const backends = unitsWithLayout(architecture, "backend");
  return [
    {
      name: "quality/source",
      files: sourceOf(units, "ts,tsx,js,jsx,mjs"),
      // A rule that a comment can switch off is a suggestion. An exception goes to eslint.config.mjs.
      linterOptions: { noInlineConfig: true },
      plugins: { sonarjs, local: localRules },
      rules: {
        "sonarjs/cognitive-complexity": ["error", 10],
        "sonarjs/no-commented-code": "error",
        "max-depth": ["error", 3],
        "max-params": ["error", 3],
        "max-classes-per-file": ["error", 1],
        "local/max-class-methods": ["error", { max: 10 }],
        "local/comment-needs-reason": "error",
        // The `data` folder is a layer of a frontend domain.
        "local/precise-name": ["error", { vagueWords: VAGUE_WORDS, allowedFolders: ["data"] }],
      },
    },
    {
      name: "quality/size",
      files: sourceOf(units, "ts,js,mjs"),
      ignores: TEST_FILES,
      rules: { "max-lines": lines(300), "max-lines-per-function": lines(50) },
    },
    {
      name: "quality/component-size",
      files: sourceOf(units, "tsx,jsx"),
      ignores: TEST_FILES,
      rules: { "max-lines": lines(300), "max-lines-per-function": lines(100) },
    },
    ...(backends.length === 0
      ? []
      : [
          {
            name: "quality/use-cases",
            files: backends.map((unit) => `${sourceRoot(unit)}/domains/*/slices/*/use-cases/**`),
            ignores: TEST_FILES,
            rules: { "local/use-case-file": "error" },
          },
          {
            name: "quality/facades",
            files: backends.map((unit) => `${sourceRoot(unit)}/domains/*/facade.ts`),
            rules: { "local/facade-contract": "error" },
          },
        ]),
    ...testingConfig(units.map(sourceRoot)),
  ];
}
