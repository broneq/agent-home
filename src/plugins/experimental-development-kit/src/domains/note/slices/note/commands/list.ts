import type { Command } from "../../../../../shared/cli/index.ts";
import { renderKnownNotes } from "../render/known-notes.ts";
import { recallNotes } from "../use-cases/recall-notes.ts";

export const listCommand: Command = {
  name: "note list",
  summary: "The repository, its branch and the saved notes of each task",
  run() {
    const known = recallNotes(process.cwd());
    return { data: known, text: renderKnownNotes(known) };
  },
};
