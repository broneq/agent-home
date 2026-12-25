// The settings on disk: <root>/.bdk/config.yaml.
import { join } from "node:path";
import { readText } from "../../../../../shared/files/index.ts";

export function readSettings(root: string): string | null {
  return readText(join(root, ".bdk", "config.yaml"));
}
