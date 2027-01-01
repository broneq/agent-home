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
    "ready-for-human": nameOf("described well, but only a person can do it"),
    "in-progress": nameOf("somebody works on it"),
    "in-review": nameOf("the work waits for a review"),
    done: nameOf("closed, finished or abandoned"),
  })
  .describe("Only the statuses that have another name in this tracker");

const project = z
  .strictObject({
    owner: z.string().min(1).describe("The user or organization that owns the project"),
    number: z.int().positive().describe("The number in the address of the project"),
  })
  .describe("The project that keeps the statuses; without it they are labels");

const tracker = z
  .strictObject({
    // Each has a file in references/trackers/ of the `tracker` skill; a test compares them.
    kind: z.enum(["github", "forgejo"]).describe("The issue tracker"),
    project: project.optional(),
    statuses: statuses.optional(),
  })
  .refine((settings) => settings.project === undefined || settings.kind === "github", {
    path: ["project"],
    // Forgejo has projects, but no API for them.
    message: "only github can keep statuses in a project",
  })
  .describe("Where the issues of this project are; without it the `tracker` skill is off");

export const settingsSchema = z
  .strictObject({ tracker: tracker.optional() })
  .describe("Settings of BDK for this project");
