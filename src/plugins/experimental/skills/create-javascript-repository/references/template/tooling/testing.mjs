// How tests are written. The reasons are in the ADR and the patterns in AGENTS.md.
import { E2E_FOLDER } from "./boundaries/places.mjs";

const REPLACED_GLOBALLY = ["mock", "doMock", "stubGlobal"].map((property) => ({
  object: "vi",
  property,
  message: "Pass a fake of a port that this repository owns, see AGENTS.md.",
}));

export function testingConfig(sourceRoots) {
  const inSource = (pattern) => sourceRoots.map((root) => `${root}/${pattern}`);
  return [
    {
      name: "testing/tests",
      files: inSource("**/*.test.*").concat(inSource("**/testing/**")),
      rules: {
        // A builder has a method for each field that a test sets.
        "local/max-class-methods": "off",
        "no-restricted-properties": ["error", ...REPLACED_GLOBALLY],
      },
    },
    {
      name: "testing/page-tests",
      files: inSource("app/**/*.test.*").concat(inSource("domains/*/pages/**/*.test.*")),
      rules: {
        "no-restricted-imports": [
          "error",
          {
            name: "@testing-library/react",
            importNames: ["render", "screen", "within"],
            message: "Only the Page Object in testing/ renders the page and finds elements.",
          },
        ],
      },
    },
    {
      name: "testing/e2e",
      files: [`${E2E_FOLDER}/**/*.e2e.ts`],
      rules: {
        "no-restricted-syntax": [
          "error",
          {
            selector: "MemberExpression[object.name='page'][property.name=/^(getBy.+|locator)$/]",
            message: "Only a Page Object in e2e/pages/ finds elements.",
          },
        ],
      },
    },
  ];
}
