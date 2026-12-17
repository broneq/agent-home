// The report of a research agent inside an event that Claude Code sends to a hook.

export interface AgentReport {
  readonly agent: "explorer" | "web-researcher";
  /** The directory the agent worked in. */
  readonly directory: string;
  readonly text: string;
}

const AGENT = /^experimental-development-kit:(explorer|web-researcher)$/;

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

function field(value: unknown, name: string): unknown {
  return isRecord(value) ? value[name] : undefined;
}

function textField(value: unknown, name: string): string {
  const text = field(value, name);
  return typeof text === "string" ? text : "";
}

/**
 * In auto mode the report goes through the `SubagentHandback` tool and the last message is only a
 * closing remark. A remark without a header is then not a broken note.
 */
function reportText(event: unknown): string {
  if (textField(event, "hook_event_name") === "PostToolUse") {
    return textField(field(event, "tool_input"), "message");
  }
  const text = textField(event, "last_assistant_message");
  const isRemark = textField(event, "permission_mode") === "auto" && !/^---\s*$/m.test(text);
  return isRemark ? "" : text;
}

/** Null when the event is not about a research agent or carries no report. */
export function readAgentReport(event: unknown): AgentReport | null {
  const agent = AGENT.exec(textField(event, "agent_type"))?.[1];
  const text = reportText(event);
  if ((agent !== "explorer" && agent !== "web-researcher") || text.trim() === "") return null;
  return { agent, directory: textField(event, "cwd"), text };
}
