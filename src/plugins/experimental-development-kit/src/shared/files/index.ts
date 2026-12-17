// The file system, as the few operations the domains need.
import {
  appendFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { sep } from "node:path";

function hasCode(error: unknown, ...codes: readonly string[]): boolean {
  return error instanceof Error && "code" in error && codes.includes(String(error.code));
}

/** Runs `read`, or returns null when the path does not exist. */
function ifExists<T>(read: () => T): T | null {
  try {
    return read();
  } catch (error) {
    if (hasCode(error, "ENOENT", "ENOTDIR")) return null;
    throw error;
  }
}

export function readText(path: string): string | null {
  return ifExists(() => readFileSync(path, "utf8"));
}

export function listDirectory(path: string): readonly string[] {
  return ifExists(() => readdirSync(path)) ?? [];
}

export function modifiedAt(path: string): number | null {
  return ifExists(() => statSync(path).mtimeMs);
}

/**
 * Creates a file, or returns false when it exists. The `a` in the flag matters when two processes
 * create the same file: what the other one appended first is kept, not overwritten.
 */
export function createFile(path: string, text: string): boolean {
  try {
    writeFileSync(path, text, { flag: "ax" });
    return true;
  } catch (error) {
    if (hasCode(error, "EEXIST")) return false;
    throw error;
  }
}

export function appendText(path: string, text: string): void {
  appendFileSync(path, text);
}

/** Creates a directory. Returns false when a symlink on the way leads it out of `root`. */
export function makeDirectoryInside(root: string, path: string): boolean {
  mkdirSync(path, { recursive: true });
  return realpathSync(path).startsWith(realpathSync(root) + sep);
}
