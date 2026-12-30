export const maxClassMethods = {
  meta: {
    type: "suggestion",
    schema: [
      { type: "object", properties: { max: { type: "integer" } }, additionalProperties: false },
    ],
    defaultOptions: [{ max: 10 }],
    messages: {
      tooMany:
        "This class has {{count}} methods, the limit is {{max}}. Split it by responsibility.",
    },
  },
  create(context) {
    const [{ max }] = context.options;
    return {
      ClassBody(node) {
        const count = node.body.filter(
          (member) => member.type === "MethodDefinition" && member.kind !== "constructor",
        ).length;
        if (count > max) {
          context.report({ node: node.parent, messageId: "tooMany", data: { count, max } });
        }
      },
    };
  },
};
