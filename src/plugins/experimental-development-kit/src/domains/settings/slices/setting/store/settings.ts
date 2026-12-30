// The settings on disk: <home>/.bdk/config.yaml.
import { join } from "node:path";
import { readText } from "../../../../../shared/files/index.ts";

export function settingsPath(home: string): string {
  return join(home, ".bdk", "config.yaml");
}

export function readSettings(home: string): string | null {
  return readText(settingsPath(home));
}
