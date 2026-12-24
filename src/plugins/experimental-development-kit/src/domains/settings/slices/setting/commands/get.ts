import type { Command } from "../../../../../shared/cli/index.ts";
import { renderSetting } from "../render/setting.ts";
import { lookUpSetting } from "../use-cases/look-up-setting.ts";

export const getCommand: Command = {
  name: "settings get",
  parameter: "key",
  summary: "One setting of the project, or `not set`",
  run(key) {
    const setting = lookUpSetting(process.cwd(), key);
    return { data: setting, text: renderSetting(setting) };
  },
};
