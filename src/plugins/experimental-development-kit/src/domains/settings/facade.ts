// The contract of the `settings` domain, the only reader of the settings of a project (ADR 0006).
import type { Command } from "../../shared/cli/index.ts";
import { getCommand } from "./slices/setting/commands/get.ts";
import { pathCommand } from "./slices/setting/commands/path.ts";
import { schemaCommand } from "./slices/setting/commands/schema.ts";

export interface SettingsFacade {
  readonly commands: readonly Command[];
}

export const settingsFacade: SettingsFacade = {
  commands: [getCommand, pathCommand, schemaCommand],
};
