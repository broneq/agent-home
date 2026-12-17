import assert from "node:assert/strict";
import { test } from "node:test";
import { parseReport } from "./note.ts";
import { currentRows, indexRow } from "./note-index.ts";

const FIELDS = { task: "remove-user", file: "callers.md", question: "Who?", summary: "Two: a | b" };

function report(changes: Readonly<Record<string, string>> = {}): string {
  const lines = Object.entries({ ...FIELDS, ...changes }).map(
    ([name, value]) => `${name}: ${value}`,
  );
  return `---\n${lines.join("\n")}\n---\n\n# Callers\n\n---\n\nEnd: yes\n`;
}

function noteOf(text: string) {
  const parsed = parseReport(text);
  assert.equal(parsed.status, "note");
  return parsed.note;
}

test("reads the header and keeps the whole text", () => {
  const { content, ...fields } = noteOf(report());
  assert.deepEqual(fields, { ...FIELDS, replaces: null });
  assert.equal(content, report());
});

test("repairs what agents get wrong around the header", () => {
  const variants = [
    `Here is the note:\n\n${report()}`,
    report().replace("---\n", "---\n\n"),
    report().replace("b\n---\n", "b\n"),
    report().replaceAll("\n", "\r\n"),
  ];
  for (const text of variants) assert.equal(noteOf(text).content, report());
  assert.equal(noteOf(report({ replaces: "none" })).replaces, null);
});

test("a report without a task is not an error", () => {
  assert.deepEqual(parseReport("---\ntask: none\n---\n\n# Callers"), { status: "no-task" });
});

test("rejects a report that has no safe place", () => {
  const texts = [
    "# No header",
    report({ task: "" }),
    report({ summary: "" }),
    report({ task: "../other" }),
    report({ task: "runs" }),
    report({ file: "../../x.md" }),
    report({ file: "index.md" }),
    report({ file: "run.sh" }),
    report({ replaces: "a/b.md" }),
  ];
  for (const text of texts) assert.equal(parseReport(text).status, "invalid", text);
});

test("a row keeps its columns, and a stale note leaves the list", () => {
  const note = { file: "a.md", question: "Who?", summary: "a | b", replaces: null };
  const old = indexRow(note, "code");
  const newer = indexRow({ ...note, file: "a-2.md", replaces: "a.md" }, "web");
  assert.equal(old, "- [a.md](a.md) | code | Who? | a / b\n");
  assert.equal(newer, "- [a-2.md](a-2.md) | web | Who? | a / b | stale: a.md\n");
  assert.deepEqual(currentRows(`> Data\n\n${old}${newer}`), [newer.trimEnd()]);
});
