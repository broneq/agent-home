import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMap } from "./dispatch.mjs";

test("parses entries and skips the fenced format example", () => {
  const text = [
    "# Repo map",
    "",
    "```md",
    "## <name>",
    "- path: <path>",
    "```",
    "",
    "## bdk",
    "",
    "- path: ~/projects/bdk",
    "- source: https://github.com/broneq/bdk.git",
    "",
    "Plugin marketplace.",
    "Second line.",
    "",
    "## ai-tools",
    "- path: ~/projects/ai-tools",
    "- source: none",
  ].join("\n");
  assert.deepEqual(parseMap(text, "REPOS.md"), [
    {
      name: "bdk",
      path: "~/projects/bdk",
      source: "https://github.com/broneq/bdk.git",
      description: "Plugin marketplace. Second line.",
      file: "REPOS.md",
    },
    {
      name: "ai-tools",
      path: "~/projects/ai-tools",
      source: "none",
      description: "",
      file: "REPOS.md",
    },
  ]);
});

test("rejects an entry without a path", () => {
  assert.throws(
    () => parseMap("## x\n\n- source: none\n", "f.md"),
    /entry "x" has no "- path:" line/,
  );
});
