// Notes on disk: <root>/.bdk/<task>/notes/, one index for each task.
import { join } from "node:path";
import {
  appendText,
  createFile,
  listDirectory,
  makeDirectoryInside,
  modifiedAt,
  readText,
} from "../../../../../shared/files/index.ts";
import type { TaskNotes } from "../model/known-notes.ts";
import { type Note, type NoteKind, numberedFile } from "../model/note.ts";
import { currentRows, INDEX_HEADER, indexRow } from "../model/note-index.ts";

const notesDirectory = (root: string, task: string) => join(root, ".bdk", task, "notes");

/**
 * Writes the note under its name or the next free number and adds its row to the index. Returns the
 * path, or null when the directory of the task leads out of the repository.
 */
export function writeNote(root: string, note: Note, kind: NoteKind): string | null {
  const directory = notesDirectory(root, note.task);
  if (!makeDirectoryInside(root, directory)) return null;
  const index = join(directory, "index.md");
  createFile(join(directory, ".gitignore"), "*\n");
  createFile(index, INDEX_HEADER);

  for (let attempt = 1; ; attempt += 1) {
    const file = numberedFile(note.file, attempt);
    const path = join(directory, file);
    if (createFile(path, note.content)) {
      // Agents finish at the same time. An append keeps the rows of the others, a rewrite does not.
      appendText(index, indexRow({ ...note, file }, kind));
      return path;
    }
    // The same report delivered twice is one note.
    if (readText(path) === note.content) return path;
  }
}

/** The tasks that have notes, the last used first. */
export function readTasks(root: string): readonly TaskNotes[] {
  return listDirectory(join(root, ".bdk"))
    .map((task) => {
      const index = join(notesDirectory(root, task), "index.md");
      return { task, usedAt: modifiedAt(index), text: readText(index) };
    })
    .flatMap(({ task, usedAt, text }) =>
      usedAt === null || text === null ? [] : [{ task, usedAt, rows: currentRows(text) }],
    )
    .toSorted((a, b) => b.usedAt - a.usedAt)
    .map(({ task, rows }) => ({ task, rows }));
}
