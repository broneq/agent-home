import { type Command, messageOf, type Output } from "../../../../../shared/cli/index.ts";
import { readStdin } from "../../../../../shared/stdin/index.ts";
import { collectReport } from "../use-cases/collect-report.ts";

/** A hook answers Claude Code with JSON, or with nothing. */
function answer(problem: string | null): Output {
  if (problem === null) return { data: {}, text: "" };
  const data = { systemMessage: `Note not saved: ${problem}` };
  return { data, text: JSON.stringify(data) };
}

export const saveNoteCommand: Command = {
  name: "hooks save-note",
  summary: "Hook: saves the report of a research agent, read from the event on stdin",
  // Never fails: a SubagentStop hook that exits with 2 keeps the agent running, and it would
  // write the whole note again.
  run() {
    try {
      return answer(collectReport(JSON.parse(readStdin())));
    } catch (error) {
      return answer(messageOf(error));
    }
  },
};
