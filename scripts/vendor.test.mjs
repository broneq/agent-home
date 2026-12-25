import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { relative } from "node:path";
import { test } from "node:test";
import { schemaFile, vendoredFiles } from "./vendor.mjs";

test("the committed generated files are up to date", async () => {
  for (const [path, content] of [...(await vendoredFiles()), schemaFile()]) {
    // assert.ok, because a diff of a whole library would hide the message.
    assert.ok(
      existsSync(path) && readFileSync(path, "utf8") === content,
      `${relative(process.cwd(), path)} is out of date: run \`pnpm vendor\``,
    );
  }
});
