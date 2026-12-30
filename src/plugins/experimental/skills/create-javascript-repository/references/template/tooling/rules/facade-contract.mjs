// A facade is a contract with its own types. A type alone does not hold it: TypeScript accepts a
// value with more fields than its type, so this rule compares the two and reports the extra field.
import { ESLintUtils } from "@typescript-eslint/utils";
import ts from "typescript";

const FUNCTIONS = new Set(["ArrowFunctionExpression", "FunctionDeclaration", "FunctionExpression"]);
const OPAQUE =
  ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.Never | ts.TypeFlags.TypeParameter;

function enclosingFunction(node) {
  let current = node.parent;
  while (current && !FUNCTIONS.has(current.type)) {
    current = current.parent;
  }
  return current;
}

function membersOf(type) {
  return type.isUnion() ? type.types : [type];
}

/** Finds the first field that `actual` has and `declared` does not, at any depth. */
function createFieldComparison(checker) {
  const compared = new Set();

  function extraFieldOfObject(actual, declared, at) {
    if (checker.getIndexInfosOfType(declared).length > 0) {
      return null;
    }
    for (const field of checker.getPropertiesOfType(actual)) {
      const path = at === "" ? field.name : `${at}.${field.name}`;
      const target = checker.getPropertyOfType(declared, field.name);
      const extra = target
        ? extraField(checker.getTypeOfSymbol(field), checker.getTypeOfSymbol(target), path)
        : path;
      if (extra !== null) {
        return extra;
      }
    }
    return null;
  }

  function extraFieldOfMember(actual, declared, at) {
    if (!(actual.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection))) {
      return null;
    }
    const candidates = membersOf(declared).filter((member) =>
      checker.isTypeAssignableTo(actual, member),
    );
    if (candidates.length === 0) {
      return null;
    }
    const results = candidates.map((candidate) => {
      if (candidate.flags & OPAQUE || candidate.getCallSignatures().length > 0) {
        return null;
      }
      if (checker.isArrayLikeType(actual)) {
        const [item] = checker.getTypeArguments(actual);
        const [target] = checker.getTypeArguments(candidate);
        return item && target ? extraField(item, target, `${at}[]`) : null;
      }
      return extraFieldOfObject(actual, candidate, at);
    });
    return results.includes(null) ? null : results[0];
  }

  function extraField(actual, declared, at) {
    const pair = `${actual.id}:${declared.id}`;
    if (actual === declared || compared.has(pair) || declared.flags & OPAQUE) {
      return null;
    }
    compared.add(pair);
    for (const member of membersOf(actual)) {
      const extra = extraFieldOfMember(member, declared, at);
      if (extra !== null) {
        return extra;
      }
    }
    return null;
  }

  return extraField;
}

export const facadeContract = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      reExport:
        "A facade declares its own functions and types. A re-export shows the inside of the domain.",
      insideType:
        "Declare the type in the facade. A type of a slice makes its change a change here.",
      assertion: "An assertion hides extra fields. Copy the declared fields instead.",
      noReturnType: "Declare the return type: it is the contract of this function.",
      extraField:
        "The result has the field '{{field}}', which the declared type does not name. Copy only the declared fields.",
    },
  },
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();
    const importedNames = new Set();

    const awaited = (type) => checker.getAwaitedType(type) ?? type;

    function reportExtraField(node, declared) {
      const actual = awaited(services.getTypeAtLocation(node));
      const field = createFieldComparison(checker)(actual, awaited(declared), "");
      if (field !== null) {
        context.report({ node, messageId: "extraField", data: { field } });
      }
    }

    function declaredReturnType(node) {
      const tsNode = services.esTreeNodeToTSNodeMap.get(node);
      if (node.returnType) {
        const signature = checker.getSignatureFromDeclaration(tsNode);
        return signature && checker.getReturnTypeOfSignature(signature);
      }
      const isExpression = ts.isArrowFunction(tsNode) || ts.isFunctionExpression(tsNode);
      const contextual = isExpression ? checker.getContextualType(tsNode) : undefined;
      const method = ts.isMethodDeclaration(tsNode) ? contextualMethodType(tsNode) : undefined;
      const [signature] = (contextual ?? method)?.getCallSignatures() ?? [];
      return signature && checker.getReturnTypeOfSignature(signature);
    }

    function contextualMethodType(method) {
      if (!ts.isObjectLiteralExpression(method.parent)) {
        return undefined;
      }
      const owner = checker.getContextualType(method.parent);
      const property = owner && checker.getPropertyOfType(owner, method.name.getText());
      return property && checker.getTypeOfSymbol(property);
    }

    function checkResult(expression, functionNode) {
      const declared = functionNode && declaredReturnType(functionNode);
      if (declared) {
        reportExtraField(expression, declared);
      }
    }

    function checkExportedVariable({ init }) {
      if (init?.type === "Identifier" && importedNames.has(init.name)) {
        context.report({ node: init, messageId: "reExport" });
      }
      if (init?.type === "MemberExpression" && importedNames.has(init.object.name)) {
        context.report({ node: init, messageId: "reExport" });
      }
    }

    return {
      ImportDeclaration(node) {
        for (const specifier of node.specifiers) {
          importedNames.add(specifier.local.name);
          const isType = node.importKind === "type" || specifier.importKind === "type";
          if (isType && node.source.value.startsWith("./slices/")) {
            context.report({ node: specifier, messageId: "insideType" });
          }
        }
      },
      ExportAllDeclaration(node) {
        context.report({ node, messageId: "reExport" });
      },
      ExportNamedDeclaration(node) {
        const reExportsImport = node.specifiers.some(({ local }) => importedNames.has(local.name));
        if (node.source || reExportsImport) {
          context.report({ node, messageId: "reExport" });
        }
        if (node.declaration?.type === "VariableDeclaration") {
          node.declaration.declarations.forEach(checkExportedVariable);
        }
      },
      TSTypeQuery(node) {
        context.report({ node, messageId: "insideType" });
      },
      TSAsExpression(node) {
        if (node.typeAnnotation.typeName?.name !== "const") {
          context.report({ node, messageId: "assertion" });
        }
      },
      ReturnStatement(node) {
        if (node.argument) {
          checkResult(node.argument, enclosingFunction(node));
        }
      },
      "ArrowFunctionExpression[expression=true]"(node) {
        checkResult(node.body, node);
      },
      "VariableDeclarator[id.typeAnnotation][init]"(node) {
        reportExtraField(node.init, services.getTypeAtLocation(node.id));
      },
      ":function"(node) {
        const isExported = node.parent.type === "ExportNamedDeclaration";
        const isExportedVariable = node.parent.parent?.parent?.type === "ExportNamedDeclaration";
        if ((isExported || isExportedVariable) && !declaredReturnType(node)) {
          context.report({ node, messageId: "noReturnType" });
        }
      },
    };
  },
};
