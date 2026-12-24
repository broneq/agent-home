import type { Setting } from "../model/setting.ts";

export function renderSetting(setting: Setting): string {
  switch (setting.state) {
    case "not-set":
      return "not set";
    case "invalid":
      return "invalid: .bdk/config.json is not a JSON object";
    case "set":
      return JSON.stringify(setting.value);
  }
}
