// Every setting a project can have. A new setting is added here first.
import { z } from "../../../../../../vendor/zod.mjs";

function nameOf(meaning: string) {
  return z.string().min(1).optional().describe(`Name of this status in the tracker: ${meaning}`);
}

const statuses = z
  .strictObject({
    reported: nameOf("new, nobody has looked at it yet"),
    "needs-info": nameOf("waits for an answer from a person"),
    "ready-for-agent": nameOf("described well enough for an agent to start"),
    "in-progress": nameOf("somebody works on it"),
    "in-review": nameOf("the work waits for a review"),
    done: nameOf("closed, finished or abandoned"),
  })
  .describe("Only the statuses that have another name in this tracker");

const tracker = z
  .strictObject({
    // Each has a file in references/trackers/ of the `tracker` skill; a test compares them.
    kind: z.enum(["github", "forgejo"]).describe("The issue tracker"),
    statuses: statuses.optional(),
  })
  .describe("Where the issues of this project are; without it the `tracker` skill is off");

export const settingsSchema = z
  .strictObject({ tracker: tracker.optional() })
  .describe("Settings of BDK for this project");
