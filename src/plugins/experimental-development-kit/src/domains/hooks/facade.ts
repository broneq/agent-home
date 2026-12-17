// The contract of the `hooks` domain: it answers the events of Claude Code.
import type { Command } from "../../shared/cli/index.ts";
import { saveNoteCommand } from "./slices/research-agent/commands/save-note.ts";

export interface HooksFacade {
  readonly commands: readonly Command[];
}

export const hooksFacade: HooksFacade = {
  commands: [saveNoteCommand],
};
