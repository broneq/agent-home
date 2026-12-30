// The git repository around a directory, read from files: starting git would cost time on every call.
import { basename, dirname, join, resolve } from "node:path";
import { modifiedAt, readText } from "../files/index.ts";

export interface Repository {
  /** Outside a repository, the directory itself. */
  readonly root: string;
  /**
   * The main checkout, where `.bdk/` of all worktrees is (ADR 0008). The same as `root` outside a
   * worktree, and in a worktree of a bare repository, which has no main checkout.
   */
  readonly home: string;
  /** Null outside a repository and on a detached HEAD. */
  readonly branch: string | null;
}

function findRoot(directory: string): string | null {
  if (modifiedAt(join(directory, ".git")) !== null) return directory;
  const parent = dirname(directory);
  return parent === directory ? null : findRoot(parent);
}

function findGitDirectory(root: string): string {
  const git = join(root, ".git");
  if (readText(join(git, "HEAD")) !== null) return git;
  // In a worktree or a submodule `.git` is a file that points to the real directory.
  const pointer = /^gitdir: (.+)$/m.exec(readText(git) ?? "")?.[1];
  return pointer === undefined ? git : resolve(root, pointer);
}

function findHome(root: string, gitDirectory: string): string {
  // Only the git directory of a worktree has this file.
  const common = readText(join(gitDirectory, "commondir"))?.trim();
  if (common === undefined) return root;
  const shared = resolve(gitDirectory, common);
  return basename(shared) === ".git" ? dirname(shared) : root;
}

export function findRepository(directory: string): Repository {
  const root = findRoot(resolve(directory));
  if (root === null) return { root: resolve(directory), home: resolve(directory), branch: null };
  const git = findGitDirectory(root);
  const branch = /^ref: refs\/heads\/(.+)$/m.exec(readText(join(git, "HEAD")) ?? "")?.[1];
  return { root, home: findHome(root, git), branch: branch ?? null };
}
