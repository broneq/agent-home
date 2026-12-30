// Compiler and tool directives. `eslint-disable` is absent on purpose: inline configuration is off.
const DIRECTIVE =
  /^(!|\/|#|@vitest-|@ts-expect-error|@type\b|@satisfies\b|v8 ignore|biome-ignore|webpack|turbopack)/;

/** Adjacent line comments are one comment, so only its first line needs the prefix. */
function continuesPrevious(comment, previous) {
  return (
    previous?.type === "Line" &&
    comment.type === "Line" &&
    comment.loc.start.line === previous.loc.end.line + 1 &&
    comment.loc.start.column === previous.loc.start.column
  );
}

function textOf(comment) {
  return comment.value.replace(/^\*?\s*(\*\s*)?/, "");
}

export const commentNeedsReason = {
  meta: {
    type: "suggestion",
    schema: [
      {
        type: "object",
        properties: { allowDocComments: { type: "boolean" } },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ allowDocComments: false }],
    messages: {
      noReason:
        "Say it with a name, a smaller function, a type or a test. Only a fact the code cannot show stays, as a comment that starts with `Reason:`.",
    },
  },
  create(context) {
    const [{ allowDocComments }] = context.options;
    const isAllowed = (comment) =>
      comment.type === "Shebang" ||
      (allowDocComments && comment.type === "Block" && comment.value.startsWith("*")) ||
      /^Reason: \S/.test(textOf(comment)) ||
      DIRECTIVE.test(textOf(comment));
    return {
      Program() {
        const comments = context.sourceCode.getAllComments();
        for (const [index, comment] of comments.entries()) {
          if (!continuesPrevious(comment, comments[index - 1]) && !isAllowed(comment)) {
            context.report({ loc: comment.loc, messageId: "noReason" });
          }
        }
      },
    };
  },
};
