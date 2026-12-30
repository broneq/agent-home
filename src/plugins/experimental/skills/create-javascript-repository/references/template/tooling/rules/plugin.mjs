import { commentNeedsReason } from "./comment-needs-reason.mjs";
import { facadeContract } from "./facade-contract.mjs";
import { maxClassMethods } from "./max-class-methods.mjs";
import { preciseName } from "./precise-name.mjs";
import { useCaseFile } from "./use-case-file.mjs";

export const localRules = {
  meta: { name: "local" },
  rules: {
    "comment-needs-reason": commentNeedsReason,
    "facade-contract": facadeContract,
    "max-class-methods": maxClassMethods,
    "precise-name": preciseName,
    "use-case-file": useCaseFile,
  },
};
