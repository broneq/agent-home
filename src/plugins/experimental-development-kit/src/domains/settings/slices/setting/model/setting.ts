export type Setting =
  | { readonly state: "not-set" }
  /** The file is not a JSON object, so nothing in it can be read. */
  | { readonly state: "invalid" }
  /** What the value means is known only to the skill that asks for it. */
  | { readonly state: "set"; readonly value: unknown };

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Finds a setting in the text of the file; null means that there is no file. */
export function findSetting(text: string | null, key: string): Setting {
  if (text === null) return { state: "not-set" };
  const settings = parseJson(text);
  if (typeof settings !== "object" || settings === null || Array.isArray(settings)) {
    return { state: "invalid" };
  }
  const value = new Map<string, unknown>(Object.entries(settings)).get(key);
  return value === undefined ? { state: "not-set" } : { state: "set", value };
}
