import { z } from "../../../../../../vendor/zod.mjs";
import { settingsSchema } from "../model/settings-schema.ts";

/** The schema of the settings as JSON Schema, which editors understand. */
export function describeSettings(): unknown {
  return z.toJSONSchema(settingsSchema);
}
