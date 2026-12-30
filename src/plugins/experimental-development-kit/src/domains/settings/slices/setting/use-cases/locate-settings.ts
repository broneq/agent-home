import { findRepository } from "../../../../../shared/repository/index.ts";
import { settingsPath } from "../store/settings.ts";

/** The file with the settings of the repository around `directory`. */
export function locateSettings(directory: string): string {
  return settingsPath(findRepository(directory).home);
}
