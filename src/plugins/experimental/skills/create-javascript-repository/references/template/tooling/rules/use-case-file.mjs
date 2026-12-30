import path from "node:path";

const TYPE_DECLARATIONS = new Set(["TSInterfaceDeclaration", "TSTypeAliasDeclaration"]);

function camelCase(kebab) {
  return kebab.replace(/-([a-z0-9])/g, (_match, letter) => letter.toUpperCase());
}

function namesOfDeclaration(declaration) {
  if (declaration.type === "VariableDeclaration") {
    return declaration.declarations.map(({ id }) => id.name);
  }
  return TYPE_DECLARATIONS.has(declaration.type) ? [] : [declaration.id?.name];
}

function exportedNames(statement) {
  if (statement.type === "ExportDefaultDeclaration") {
    return ["default"];
  }
  if (statement.type === "ExportAllDeclaration") {
    return ["*"];
  }
  if (statement.type !== "ExportNamedDeclaration" || statement.exportKind === "type") {
    return [];
  }
  return statement.declaration
    ? namesOfDeclaration(statement.declaration)
    : statement.specifiers.map(({ exported }) => exported.name);
}

export const useCaseFile = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: {
      oneOperation:
        "A use case file holds one operation: export only '{{expected}}' and its types, not '{{actual}}'.",
    },
  },
  create(context) {
    const expected = camelCase(path.basename(context.filename).split(".")[0]);
    return {
      Program(node) {
        const names = node.body.flatMap(exportedNames);
        if (names.length !== 1 || names[0] !== expected) {
          const actual = names.join(", ") || "nothing";
          context.report({ node, messageId: "oneOperation", data: { expected, actual } });
        }
      },
    };
  },
};
