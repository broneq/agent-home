import type { KnownNotes } from "../model/known-notes.ts";

// Old tasks pile up, and this text enters the conversation at every use of a skill.
const TASKS_WITH_ROWS = 5;

export function renderKnownNotes({ root, home, branch, tasks }: KnownNotes): string {
  const older = tasks.slice(TASKS_WITH_ROWS).map(({ task }) => task);
  return [
    `root: ${root}`,
    `notes: ${home}/.bdk/<task>/notes/`,
    `branch: ${branch ?? "none"}`,
    ...tasks.slice(0, TASKS_WITH_ROWS).flatMap(({ task, rows }) => [`task ${task}:`, ...rows]),
    ...(older.length > 0 ? [`older tasks, read their index.md: ${older.join(", ")}`] : []),
    ...(tasks.length === 0 ? ["no saved notes"] : []),
  ].join("\n");
}
