// The git repository around a directory, read from files: starting git would cost time on every call.
import { dirname, join, resolve } from "node:path";
import { modifiedAt, readText } from "../files/index.ts";

export interface Repository {
  /** Outside a repository, the directory itself. */
  readonly root: string;
  /** Null outside a repository and on a detached HEAD. */
  readonly branch: string | null;
}

function findRoot(directory: string): string | null {
  if (modifiedAt(join(directory, ".git")) !== null) return directory;
  const parent = dirname(directory);
  return parent === directory ? null : findRoot(parent);
}

function readHead(root: string): string | null {
  const git = join(root, ".git");
  const head = readText(join(git, "HEAD"));
  if (head !== null) return head;
  // In a worktree or a submodule `.git` is a file that points to the real directory.
  const pointer = /^gitdir: (.+)$/m.exec(readText(git) ?? "")?.[1];
  return pointer === undefined ? null : readText(join(resolve(root, pointer), "HEAD"));
}

export function findRepository(directory: string): Repository {
  const root = findRoot(resolve(directory));
  if (root === null) return { root: resolve(directory), branch: null };
  const branch = /^ref: refs\/heads\/(.+)$/m.exec(readHead(root) ?? "")?.[1];
  return { root, branch: branch ?? null };
}
