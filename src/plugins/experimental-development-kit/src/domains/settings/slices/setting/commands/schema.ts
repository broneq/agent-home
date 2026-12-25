import type { Command } from "../../../../../shared/cli/index.ts";
import { describeSettings } from "../use-cases/describe-settings.ts";

export const schemaCommand: Command = {
  name: "settings schema",
  summary: "JSON Schema of .bdk/config.yaml",
  run() {
    const schema = describeSettings();
    return { data: schema, text: JSON.stringify(schema, null, 2) };
  },
};
