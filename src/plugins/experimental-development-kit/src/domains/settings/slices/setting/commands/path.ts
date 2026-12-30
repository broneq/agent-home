import type { Command } from "../../../../../shared/cli/index.ts";
import { locateSettings } from "../use-cases/locate-settings.ts";

export const pathCommand: Command = {
  name: "settings path",
  summary: "Where the settings of the project are, also when the file does not exist yet",
  run() {
    const path = locateSettings(process.cwd());
    return { data: { path }, text: path };
  },
};
