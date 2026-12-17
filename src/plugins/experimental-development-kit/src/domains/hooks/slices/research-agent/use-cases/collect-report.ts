import { noteFacade, type RecordNoteRequest } from "../../../../note/facade.ts";
import { type AgentReport, readAgentReport } from "../model/agent-report.ts";

const SOURCE: Readonly<Record<AgentReport["agent"], RecordNoteRequest["source"]>> = {
  explorer: "codebase",
  "web-researcher": "web",
};

/**
 * Takes the report of a research agent out of the event and has it kept as a note. Returns what
 * went wrong, or null.
 */
export function collectReport(event: unknown): string | null {
  const report = readAgentReport(event);
  if (report === null) return null;
  const { agent, directory, text } = report;
  const result = noteFacade.recordNote({ directory, report: text, source: SOURCE[agent] });
  return result.recorded ? null : result.problem;
}
