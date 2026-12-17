// The contract of the `note` domain. Its types are its own, so a change inside stops here.
import type { Command } from "../../shared/cli/index.ts";
import { listCommand } from "./slices/note/commands/list.ts";
import { recordNote } from "./slices/note/use-cases/record-note.ts";

export interface RecordNoteRequest {
  /** A directory in the repository that the note is about. */
  readonly directory: string;
  /** The whole report of the agent, with its header. */
  readonly report: string;
  /** Where the agent looked for the answer. */
  readonly source: "codebase" | "web";
}

export type RecordNoteResult =
  | { readonly recorded: true; readonly path: string }
  /** `problem` is null when the report belongs to no task and was not meant to be kept. */
  | { readonly recorded: false; readonly problem: string | null };

export interface NoteFacade {
  readonly commands: readonly Command[];
  recordNote(request: RecordNoteRequest): RecordNoteResult;
}

export const noteFacade: NoteFacade = {
  commands: [listCommand],

  recordNote({ directory, report, source }) {
    const outcome = recordNote(directory, report, source === "codebase" ? "code" : "web");
    switch (outcome.status) {
      case "recorded":
        return { recorded: true, path: outcome.path };
      case "no-task":
        return { recorded: false, problem: null };
      case "rejected":
        return { recorded: false, problem: outcome.reason };
    }
  },
};
