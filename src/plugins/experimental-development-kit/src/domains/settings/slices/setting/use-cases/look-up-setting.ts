import { findRepository } from "../../../../../shared/repository/index.ts";
import { findSetting, type Setting } from "../model/setting.ts";
import { readSettings } from "../store/settings.ts";

/** The setting `key` of the repository around `directory`. */
export function lookUpSetting(directory: string, key: string): Setting {
  return findSetting(readSettings(findRepository(directory).root), key);
}
