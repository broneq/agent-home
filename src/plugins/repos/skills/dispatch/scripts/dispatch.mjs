#!/usr/bin/env node
// Routes a zlecenie (a task for another repository) per docs/adr/0002:
// a running Capitan gets it, a repo with no session gets a new plain session,
// a repo with any other session stops the dispatch.
//
//   dispatch.mjs --list                    print the repo map as JSON
//   dispatch.mjs <repo> [--session <name>] [--dry-run] < text
//                                          route the zlecenie read from stdin;
//                                          --session is this session's name, for
//                                          the Origin line Capitan reports back to
//
// Prints one JSON object. Exit 0 for every routing decision (including
// "stop"), 1 for an error the caller must fix first.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// scripts/ -> dispatch/ -> repos/ -> skills/ -> repo root. realpath follows the
// ~/.claude/skills symlinks back into the agent-home checkout.
const HOME_REPO = resolve(dirname(realpathSync(fileURLToPath(import.meta.url))), "../../../..");
const MAP_FILES = [
  join(HOME_REPO, "REPOS.md"),
  join(homedir(), ".config/agent-home/repos.local.md"),
];
const PROMPT_TIMEOUT_MS = "60000";

class DispatchError extends Error {
  constructor(code, message, extra = {}) {
    super(message);
    this.code = code;
    this.extra = extra;
  }
}

function expandHome(path) {
  return path.startsWith("~/") ? join(homedir(), path.slice(2)) : path;
}

/** Lines outside fenced code blocks: the map's format example is fenced. */
function unfencedLines(text) {
  let fenced = false;
  return text.split("\n").filter((line) => {
    if (line.startsWith("```")) {
      fenced = !fenced;
      return false;
    }
    return !fenced;
  });
}

/** Adds one body line of an entry: a `- path:` / `- source:` field or description text. */
function addEntryLine(entry, line) {
  const field = line.match(/^- (path|source):\s*(.+?)\s*$/);
  if (field) entry[field[1]] = field[2];
  else if (line.trim()) entry.description = `${entry.description} ${line.trim()}`.trim();
}

/** Parses `## name` entries with `- path:` / `- source:` lines; skips fenced code. */
export function parseMap(text, file) {
  const entries = [];
  let current = null;
  for (const line of unfencedLines(text)) {
    const heading = line.match(/^## (.+?)\s*$/);
    if (heading) {
      current = { name: heading[1], path: null, source: null, description: "", file };
      entries.push(current);
    } else if (current && !line.startsWith("#")) {
      addEntryLine(current, line);
    }
  }
  for (const entry of entries) {
    if (!entry.path)
      throw new DispatchError("bad-map", `${file}: entry "${entry.name}" has no "- path:" line`);
  }
  return entries;
}

function loadMap() {
  const entries = MAP_FILES.filter((file) => existsSync(file)).flatMap((file) =>
    parseMap(readFileSync(file, "utf8"), file),
  );
  const seen = new Map();
  for (const entry of entries) {
    const key = entry.name.toLowerCase();
    if (seen.has(key)) {
      throw new DispatchError(
        "bad-map",
        `"${entry.name}" is in both ${seen.get(key)} and ${entry.file}`,
      );
    }
    seen.set(key, entry.file);
  }
  return entries;
}

function herdr(args) {
  const out = execFileSync("herdr", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return JSON.parse(out).result;
}

const commonDirs = new Map();
/** The git common dir identifies a repository across all of its worktrees. */
function commonDir(dir) {
  if (!dir) return null;
  if (!commonDirs.has(dir)) {
    let value = null;
    try {
      const out = execFileSync(
        "git",
        ["-C", dir, "rev-parse", "--path-format=absolute", "--git-common-dir"],
        {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        },
      );
      value = realpathSync(out.trim());
    } catch {
      value = null;
    }
    commonDirs.set(dir, value);
  }
  return commonDirs.get(dir);
}

function describeAgent(agent) {
  return {
    pane: agent.pane_id,
    agent: agent.agent,
    status: agent.agent_status,
    cwd: agent.cwd,
    title: agent.terminal_title_stripped ?? "",
  };
}

function findWorkspace(entry, target, workspaces) {
  const byWorktree = workspaces.find(
    (w) => w.worktree && commonDir(w.worktree.repo_root) === target,
  );
  if (byWorktree) return byWorktree.workspace_id;
  const pane = herdr(["pane", "list"]).panes.find((p) => commonDir(p.cwd) === target);
  if (pane) return pane.workspace_id;
  return workspaces.find((w) => w.label === entry.name)?.workspace_id ?? null;
}

function agentName(repoName) {
  const slug = repoName
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .slice(0, 26);
  return `${slug}-${Date.now().toString(36).slice(-5)}`;
}

function promptAgent(target, text) {
  herdr([
    "agent",
    "prompt",
    target,
    text,
    "--wait",
    "--until",
    "working",
    "--until",
    "blocked",
    "--timeout",
    PROMPT_TIMEOUT_MS,
  ]);
}

/** Capitan marks its pane with role=capitan and its own session id; a stale mark from an earlier session does not count. */
function isCapitan(agent) {
  return agent.tokens?.role === "capitan" && agent.tokens?.session === agent.agent_session?.value;
}

/** The map entry of the target repo, its checkout path and its git common dir. */
function resolveTarget(map, repoName) {
  const entry = map.find((e) => e.name.toLowerCase() === repoName.toLowerCase());
  if (!entry) {
    throw new DispatchError("unknown-repo", `"${repoName}" is not in the repo map`, {
      known: map.map((e) => e.name),
    });
  }
  const path = expandHome(entry.path);
  if (!existsSync(path)) {
    throw new DispatchError("missing-checkout", `${path} does not exist`, { source: entry.source });
  }
  const target = commonDir(path);
  if (!target) throw new DispatchError("not-a-repo", `${path} is not a git repository`);
  return { entry, path, target };
}

function route(repoName, session, dryRun) {
  if (process.env.HERDR_ENV !== "1" || !process.env.HERDR_PANE_ID) {
    throw new DispatchError("no-herdr", "dispatch runs only inside a Herdr pane");
  }
  const map = loadMap();
  const { entry, path, target } = resolveTarget(map, repoName);

  const ownPane = process.env.HERDR_PANE_ID;
  const origin = commonDir(process.cwd());
  if (origin === target) {
    throw new DispatchError(
      "same-repo",
      "the target is the current repository: this is not a zlecenie",
    );
  }
  const originName =
    map.find((e) => commonDir(expandHome(e.path)) === origin)?.name ?? basename(process.cwd());
  const originLine = `Origin: ${originName}, session ${session ?? "unknown"}, Herdr pane ${ownPane}`;

  const text = readFileSync(0, "utf8").trim();
  if (!text) throw new DispatchError("empty", "the zlecenie text on stdin is empty");

  const sessions = herdr(["agent", "list"]).agents.filter(
    (a) => a.pane_id !== ownPane && commonDir(a.cwd) === target,
  );
  const capitans = sessions.filter(isCapitan);
  const base = { repo: entry.name, path, dryRun };

  if (capitans.length > 1) {
    return {
      ...base,
      route: "stop",
      reason: "several Capitans run in this repo",
      sessions: capitans.map(describeAgent),
    };
  }
  if (capitans.length === 1) {
    const [capitan] = capitans;
    // A running Capitan opens any task the user's message gives; /capitan would run its Start again.
    if (!dryRun) promptAgent(capitan.pane_id, `${text}\n\n${originLine}`);
    return { ...base, route: "capitan", pane: capitan.pane_id, workspace: capitan.workspace_id };
  }
  if (sessions.length > 0) {
    return {
      ...base,
      route: "stop",
      reason: "another session works in this repo",
      sessions: sessions.map(describeAgent),
    };
  }

  const workspaces = herdr(["workspace", "list"]).workspaces;
  const workspace = findWorkspace(entry, target, workspaces);
  const name = agentName(entry.name);
  if (dryRun)
    return { ...base, route: "new-session", workspace: workspace ?? "(new)", agent: name };

  const pane = workspace
    ? herdr([
        "tab",
        "create",
        "--workspace",
        workspace,
        "--cwd",
        path,
        "--label",
        `from ${originName}`,
        "--no-focus",
      ]).root_pane
    : herdr(["workspace", "create", "--cwd", path, "--label", entry.name, "--no-focus"]).root_pane;
  herdr(["agent", "start", name, "--kind", "claude", "--pane", pane.pane_id, "--", "-n", name]);
  promptAgent(name, `${text}\n\n${originLine}`);
  return {
    ...base,
    route: "new-session",
    workspace: pane.workspace_id,
    pane: pane.pane_id,
    agent: name,
  };
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      list: { type: "boolean" },
      session: { type: "string" },
      "dry-run": { type: "boolean" },
    },
  });
  if (values.list) return loadMap();
  if (positionals.length !== 1) {
    throw new DispatchError(
      "usage",
      "usage: dispatch.mjs --list | dispatch.mjs <repo> [--session <name>] [--dry-run] < zlecenie",
    );
  }
  return route(positionals[0], values.session, Boolean(values["dry-run"]));
}

if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  try {
    console.log(JSON.stringify(main(), null, 2));
  } catch (error) {
    const stderr = error.stderr ? String(error.stderr).trim() : undefined;
    const code = error instanceof DispatchError ? error.code : "failed";
    console.log(
      JSON.stringify(
        { error: code, message: error.message, ...(error.extra ?? {}), stderr },
        null,
        2,
      ),
    );
    process.exitCode = 1;
  }
}
