import { findRepository } from "../../../../../shared/repository/index.ts";
import type { KnownNotes } from "../model/known-notes.ts";
import { readTasks } from "../store/notes.ts";

/** What is already known about the tasks of the repository around `directory`. */
export function recallNotes(directory: string): KnownNotes {
  const repository = findRepository(directory);
  return { ...repository, tasks: readTasks(repository.root) };
}
