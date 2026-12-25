import { parse } from "../../../../../../vendor/yaml.mjs";
import { settingsSchema } from "./settings-schema.ts";

export type Setting =
  | { readonly state: "not-set" }
  /** The file breaks YAML or the schema, so nothing in it is used. */
  | { readonly state: "invalid"; readonly problems: readonly string[] }
  | { readonly state: "set"; readonly value: unknown };

type Parsed = { readonly content: unknown } | { readonly problem: string };

function parseYaml(text: string): Parsed {
  try {
    // An empty file, or one with comments only, is a file without settings.
    return { content: parse(text) ?? {} };
  } catch (error) {
    // The first line has the reason and the place; the rest draws the source.
    const [reason = ""] = String(error instanceof Error ? error.message : error).split("\n");
    return { problem: reason.replace(/:$/, "") };
  }
}

/** Finds a setting in the text of the file; null means that there is no file. */
export function findSetting(text: string | null, key: string): Setting {
  if (text === null) return { state: "not-set" };
  const parsed = parseYaml(text);
  if ("problem" in parsed) return { state: "invalid", problems: [parsed.problem] };
  const { data, error } = settingsSchema.safeParse(parsed.content);
  if (error) {
    const problems = error.issues.map(({ path, message }) =>
      path.length === 0 ? message : `${path.join(".")}: ${message}`,
    );
    return { state: "invalid", problems };
  }
  const value = new Map<string, unknown>(Object.entries(data)).get(key);
  return value === undefined ? { state: "not-set" } : { state: "set", value };
}
