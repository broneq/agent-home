import { findRepository } from "../../../../../shared/repository/index.ts";
import { type NoteKind, parseReport } from "../model/note.ts";
import { writeNote } from "../store/notes.ts";

export type RecordOutcome =
  | { readonly status: "recorded"; readonly path: string }
  /** The report says that it belongs to no task, so nobody wants it kept. */
  | { readonly status: "no-task" }
  | { readonly status: "rejected"; readonly reason: string };

/** Keeps the report of an agent as a note of its task, in the repository around `directory`. */
export function recordNote(directory: string, report: string, kind: NoteKind): RecordOutcome {
  const parsed = parseReport(report);
  if (parsed.status === "no-task") return parsed;
  if (parsed.status === "invalid") return { status: "rejected", reason: parsed.reason };
  const path = writeNote(findRepository(directory).root, parsed.note, kind);
  return path === null
    ? { status: "rejected", reason: `.bdk/${parsed.note.task} leads out of the repository` }
    : { status: "recorded", path };
}
