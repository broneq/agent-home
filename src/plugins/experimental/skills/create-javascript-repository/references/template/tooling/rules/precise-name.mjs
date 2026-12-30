import path from "node:path";

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Names that a framework gives: `[id]`, `(group)`, `_private`, `@slot`.
const FRAMEWORK_SEGMENT = /^[[(_@]/;

function wordsOf(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .split(/[^a-z0-9]+/);
}

function segmentsAfterSource(filename) {
  const segments = filename.split(path.sep);
  const inSource = segments.slice(segments.lastIndexOf("src") + 1);
  const file = inSource.pop() ?? "";
  return { folders: inSource, file: file.split(".")[0] };
}

export const preciseName = {
  meta: {
    type: "suggestion",
    schema: [
      {
        type: "object",
        properties: {
          vagueWords: { type: "array", items: { type: "string" } },
          allowedFolders: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ vagueWords: [], allowedFolders: [] }],
    messages: {
      vague: "'{{word}}' in '{{name}}' does not say what it does. Name the action or the thing.",
      notKebab: "'{{name}}' is not kebab-case.",
    },
  },
  create(context) {
    const [{ vagueWords, allowedFolders }] = context.options;

    function reportVague(node, name) {
      const word = wordsOf(name).find((candidate) => vagueWords.includes(candidate));
      if (word !== undefined) {
        context.report({ node, messageId: "vague", data: { word, name } });
      }
    }

    function checkDeclared(node) {
      if (node.id?.type === "Identifier") {
        reportVague(node.id, node.id.name);
      }
    }

    return {
      Program(node) {
        const { folders, file } = segmentsAfterSource(context.filename);
        const names = [...folders.filter((folder) => !allowedFolders.includes(folder)), file];
        for (const name of names.filter((candidate) => !FRAMEWORK_SEGMENT.test(candidate))) {
          if (!KEBAB_CASE.test(name)) {
            context.report({ node, messageId: "notKebab", data: { name } });
          }
          reportVague(node, name);
        }
      },
      FunctionDeclaration: checkDeclared,
      ClassDeclaration: checkDeclared,
      "VariableDeclarator[init.type=/^(ArrowFunctionExpression|FunctionExpression|ClassExpression)$/]":
        checkDeclared,
      "MethodDefinition[key.type='Identifier']"(node) {
        reportVague(node.key, node.key.name);
      },
    };
  },
};
