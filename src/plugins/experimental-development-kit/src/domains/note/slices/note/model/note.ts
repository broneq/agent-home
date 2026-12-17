// A note and the report of an agent it is read from.

/** `code` comes from the codebase, `web` from outside it. */
export type NoteKind = "code" | "web";

export interface Note {
  readonly task: string;
  readonly file: string;
  readonly question: string;
  readonly summary: string;
  /** The file name of the note that this one makes stale. */
  readonly replaces: string | null;
  readonly content: string;
}

export type ParsedReport =
  | { readonly status: "note"; readonly note: Note }
  | { readonly status: "no-task" }
  | { readonly status: "invalid"; readonly reason: string };

const FIELD = /^([\w-]+):(.*)$/;
// One path segment. Branch names become task names, so upper case, dots and underscores stay.
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
/** The old `bdk` plugin keeps its files in `.bdk/runs`. */
const RESERVED_TASK = "runs";
/** Agents also write this in an optional field instead of leaving it out. */
const NONE = "none";

interface Header {
  readonly fields: ReadonlyMap<string, string>;
  readonly body: string;
}

/** The line after `index` that is not blank. */
function nextText(lines: readonly string[], index: number): string {
  return lines.slice(index + 1).find((line) => line.trim() !== "") ?? "";
}

/**
 * Splits a report into header and body. It skips what the agent says before the header and accepts
 * a header without its closing `---`, because agents do both.
 */
function splitHeader(report: string): Header | null {
  const lines = report.replaceAll("\r\n", "\n").split("\n");
  const start = lines.findIndex(
    (line, index) => line.trim() === "---" && nextText(lines, index).startsWith("task:"),
  );
  if (start === -1) return null;

  const rest = lines.slice(start + 1);
  const length = rest.findIndex((line) => line.trim() !== "" && !FIELD.test(line));
  const end = length === -1 ? rest.length : length;
  const fields = rest.slice(0, end).flatMap((line): [string, string][] => {
    const [, name, value] = FIELD.exec(line) ?? [];
    return name === undefined || value === undefined ? [] : [[name, value.trim()]];
  });
  const body = rest.slice(rest[end]?.trim() === "---" ? end + 1 : end);
  return { fields: new Map(fields), body: body.join("\n").trim() };
}

function isTask(name: string): boolean {
  return NAME.test(name) && name !== RESERVED_TASK;
}

function isNoteFile(name: string): boolean {
  return NAME.test(name) && name.endsWith(".md") && name !== "index.md";
}

/** Why the note has no safe place or cannot get a row in the index; null when it can. */
function findProblem(note: Note): string | null {
  if (!isTask(note.task)) return `"${note.task}" is no task name`;
  const file = [note.file, note.replaces ?? note.file].find((name) => !isNoteFile(name));
  if (file !== undefined) return `"${file}" is no file name of a note`;
  if (note.question === "" || note.summary === "") return "the header lacks question or summary";
  return null;
}

function toNote({ fields, body }: Header): Note {
  const field = (name: string) => fields.get(name) ?? "";
  const header = [...fields].map(([name, value]) => `${name}: ${value}`).join("\n");
  return {
    task: field("task"),
    file: field("file"),
    question: field("question"),
    summary: field("summary"),
    replaces: ["", NONE].includes(field("replaces")) ? null : field("replaces"),
    content: `---\n${header}\n---\n\n${body}\n`,
  };
}

export function parseReport(report: string): ParsedReport {
  const header = splitHeader(report);
  if (header === null) return { status: "invalid", reason: "the report has no header" };
  if (header.fields.get("task") === NONE) return { status: "no-task" };
  const note = toNote(header);
  const problem = findProblem(note);
  return problem === null ? { status: "note", note } : { status: "invalid", reason: problem };
}

/** The name for the given attempt: `callers.md`, then `callers-2.md`, `callers-3.md`. */
export function numberedFile(file: string, attempt: number): string {
  return attempt === 1 ? file : file.replace(/\.md$/, `-${attempt}.md`);
}
