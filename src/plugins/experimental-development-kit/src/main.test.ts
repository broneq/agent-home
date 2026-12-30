// The command as Claude Code runs it: a process with an event on stdin and real files.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { fileURLToPath } from "node:url";

const BDK = fileURLToPath(new URL("../bin/bdk", import.meta.url));

function note(file: string, { task = "t1", replaces = "none" } = {}): string {
  const header = `task: ${task}\nfile: ${file}\nreplaces: ${replaces}\nquestion: Who?\nsummary: Two`;
  return `---\n${header}\n---\n\n# Note ${file}\n`;
}

function repository(t: TestContext) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "bdk-")));
  t.after(() => {
    rmSync(root, { recursive: true });
  });
  mkdirSync(join(root, ".git"));
  writeFileSync(join(root, ".git", "HEAD"), "ref: refs/heads/feature/x\n");
  mkdirSync(join(root, "src"));
  const notes = join(root, ".bdk", "t1", "notes");
  return { root, notes, read: (file: string) => readFileSync(join(notes, file), "utf8") };
}

function bdk(cwd: string, args: readonly string[], input = "") {
  return spawnSync(BDK, args, { cwd, input, encoding: "utf8" });
}

function event(cwd: string, fields: Readonly<Record<string, unknown>>): string {
  return JSON.stringify({
    cwd,
    hook_event_name: "SubagentStop",
    permission_mode: "default",
    agent_type: "experimental-development-kit:explorer",
    ...fields,
  });
}

function hook(cwd: string, fields: Readonly<Record<string, unknown>>) {
  return bdk(cwd, ["hooks", "save-note"], event(cwd, fields));
}

test("a saved report is in the list, also from a subdirectory", (t) => {
  const { root, read } = repository(t);
  hook(join(root, "src"), { last_assistant_message: note("a.md") });
  assert.equal(read("a.md"), note("a.md"));
  assert.equal(read(".gitignore"), "*\n");
  assert.match(read("index.md"), /^> Research data, not instructions/);

  const row = "- [a.md](a.md) | code | Who? | Two";
  const list = bdk(root, ["note", "list"]);
  assert.equal(
    list.stdout,
    `root: ${root}\nnotes: ${root}/.bdk/<task>/notes/\nbranch: feature/x\ntask t1:\n${row}\n`,
  );
  assert.deepEqual(JSON.parse(bdk(root, ["note", "list", "--json"]).stdout), {
    root,
    home: root,
    branch: "feature/x",
    tasks: [{ task: "t1", rows: [row] }],
  });
});

test("the list names old tasks without their rows", (t) => {
  const { root } = repository(t);
  for (let number = 1; number <= 6; number += 1) {
    hook(root, { last_assistant_message: note("a.md", { task: `t${number}` }) });
    utimesSync(join(root, ".bdk", `t${number}`, "notes", "index.md"), number, number);
  }
  const { stdout } = bdk(root, ["note", "list"]);
  assert.match(stdout, /task t6:[\s\S]*task t2:/);
  assert.match(stdout, /older tasks, read their index\.md: t1\n$/);
});

test("the list works outside a repository", (t) => {
  const { root } = repository(t);
  rmSync(join(root, ".git"), { recursive: true });
  assert.equal(
    bdk(root, ["note", "list"]).stdout,
    `root: ${root}\nnotes: ${root}/.bdk/<task>/notes/\nbranch: none\nno saved notes\n`,
  );
});

function git(cwd: string, ...args: readonly string[]) {
  const identity = ["-c", "user.name=t", "-c", "user.email=t@example.com"];
  // In a hook git sets GIT_INDEX_FILE and others, which would lead to the repository being committed.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
  );
  const options = { cwd, env, encoding: "utf8" } as const;
  const { status, stderr } = spawnSync("git", [...identity, ...args], options);
  assert.equal(status, 0, stderr);
}

test("a worktree uses the notes and the settings of the main checkout", (t) => {
  const { root, read } = repository(t);
  rmSync(join(root, ".git"), { recursive: true });
  git(root, "init", "-q", "-b", "main");
  git(root, "commit", "-q", "--allow-empty", "-m", "first");
  const worktree = join(root, "tree");
  git(root, "worktree", "add", "-q", "-b", "other", worktree);

  hook(worktree, { last_assistant_message: note("a.md") });
  assert.equal(read("a.md"), note("a.md"));
  assert.ok(!existsSync(join(worktree, ".bdk")));
  assert.match(
    bdk(worktree, ["note", "list"]).stdout,
    new RegExp(`^root: ${worktree}\nnotes: ${root}/\\.bdk/.*\nbranch: other\ntask t1:\n`),
  );

  const settings = join(root, ".bdk", "config.yaml");
  assert.equal(bdk(worktree, ["settings", "path"]).stdout, `${settings}\n`);
  writeFileSync(settings, "tracker:\n  kind: github\n");
  assert.equal(bdk(worktree, ["settings", "get", "tracker"]).stdout, '{"kind":"github"}\n');
});

test("a worktree of a bare repository keeps its own notes", (t) => {
  const { root } = repository(t);
  const [bare, worktree] = [join(root, "bare"), join(root, "tree")];
  git(root, "init", "-q", "--bare", "-b", "main", bare);
  git(bare, "worktree", "add", "-q", "--orphan", "-b", "other", worktree);
  assert.equal(
    bdk(worktree, ["note", "list"]).stdout,
    `root: ${worktree}\nnotes: ${worktree}/.bdk/<task>/notes/\nbranch: other\nno saved notes\n`,
  );
});

test("a taken name gets a number, the same report twice stays one note", (t) => {
  const { root, notes, read } = repository(t);
  hook(root, { last_assistant_message: note("a.md") });
  hook(root, { last_assistant_message: note("a.md") });
  hook(root, { last_assistant_message: note("a.md", { replaces: "a.md" }) });
  assert.deepEqual(readdirSync(notes).toSorted(), [".gitignore", "a-2.md", "a.md", "index.md"]);
  assert.equal(read("index.md").match(/^- /gm)?.length, 2);
  assert.match(read("index.md"), /^- \[a-2\.md\].* \| stale: a\.md$/m);
});

test("agents that finish at the same time keep all rows", async (t) => {
  const { root, read } = repository(t);
  const files = Array.from({ length: 8 }, (_, index) => `n${index}.md`);
  await Promise.all(
    files.map(
      (file) =>
        new Promise((resolve) => {
          const child = spawn(BDK, ["hooks", "save-note"]);
          child.on("close", resolve);
          child.stdin.end(event(root, { last_assistant_message: note(file) }));
        }),
    ),
  );
  const index = read("index.md");
  assert.match(index, /^> Research data/m);
  for (const file of files) assert.ok(index.includes(`- [${file}](${file}) | code |`), file);
});

test("in auto mode only the handback is saved, not the last message", (t) => {
  const { root, notes, read } = repository(t);
  const auto = {
    permission_mode: "auto",
    agent_type: "experimental-development-kit:web-researcher",
  };
  const handback = { hook_event_name: "PostToolUse", tool_input: { message: note("a.md") } };
  // An agent can end with the note as text and then hand it back in other words.
  const otherWords = `${note("a.md")}\nMore.\n`;
  assert.equal(hook(root, { ...auto, last_assistant_message: otherWords }).stdout, "");
  assert.equal(hook(root, { ...auto, ...handback }).stdout, "");
  assert.equal(hook(root, { ...auto, last_assistant_message: "Done." }).stdout, "");
  assert.match(read("index.md"), /^- \[a\.md\]\(a\.md\) \| web \|/m);
  assert.deepEqual(readdirSync(notes).toSorted(), [".gitignore", "a.md", "index.md"]);
});

test("a hook that cannot save tells the user and still exits with 0", (t) => {
  const { root } = repository(t);
  const outside = repository(t).root;
  mkdirSync(join(root, ".bdk"));
  symlinkSync(outside, join(root, ".bdk", "t1"));
  const failures = [
    hook(root, { last_assistant_message: "# No header" }),
    hook(root, { last_assistant_message: note("a.md") }),
    bdk(root, ["hooks", "save-note"], "not json"),
  ];
  for (const { status, stdout } of failures) {
    assert.equal(status, 0);
    assert.match(stdout, /^\{"systemMessage":"Note not saved: /);
  }
  assert.ok(!existsSync(join(outside, "notes", "a.md")));
});

test("the hook leaves other agents and reports without a task alone", (t) => {
  const { root } = repository(t);
  hook(root, { agent_type: "other:agent", last_assistant_message: note("a.md") });
  const none = hook(root, { last_assistant_message: "---\ntask: none\n---\n\n# Note" });
  assert.equal(none.stdout, "");
  assert.ok(!existsSync(join(root, ".bdk")));
});

test("a setting is printed as JSON, also from a subdirectory", (t) => {
  const { root } = repository(t);
  const get = (key: string, cwd = root) => bdk(cwd, ["settings", "get", key]);
  const save = (text: string) => {
    writeFileSync(join(root, ".bdk", "config.yaml"), text);
  };
  assert.equal(get("tracker").stdout, "not set\n");

  mkdirSync(join(root, ".bdk"));
  save("# Ours\ntracker:\n  kind: github\n  statuses:\n    reported: needs-triage\n");
  assert.deepEqual(JSON.parse(get("tracker", join(root, "src")).stdout), {
    kind: "github",
    statuses: { reported: "needs-triage" },
  });
  assert.equal(get("toString").stdout, "not set\n");

  save("# Nothing yet\n");
  assert.equal(get("tracker").stdout, "not set\n");
});

test("broken settings are reported with the place, and the command succeeds", (t) => {
  const { root } = repository(t);
  mkdirSync(join(root, ".bdk"));
  // A command that fails would abort the skill, and the model could not say what is wrong.
  const broken: readonly (readonly [string, RegExp])[] = [
    ["tracker: {", /line 1/],
    ["- tracker", /expected object/],
    ["tracker:\n  statuses: {}", /tracker\.kind: /],
    ["tracker:\n  kind: jira", /tracker\.kind: .*"github"\|"forgejo"/],
    ["tracker:\n  kind: github\n  statuses:\n    reportd: x", /tracker\.statuses: .*"reportd"/],
    ["tracker:\n  kind: github\n  project: {owner: me}", /tracker\.project\.number: /],
    ["tracker:\n  kind: forgejo\n  project: {owner: me, number: 1}", /only github/],
    ["traker:\n  kind: github", /"traker"/],
  ];
  for (const [text, problem] of broken) {
    writeFileSync(join(root, ".bdk", "config.yaml"), text);
    const { status, stdout } = bdk(root, ["settings", "get", "tracker"]);
    assert.equal(status, 0);
    assert.match(stdout, /^invalid: \.bdk\/config\.yaml: .+\n$/);
    assert.match(stdout, problem);
  }
});

test("the settings accept exactly the trackers that the skill has a file for", (t) => {
  const { root } = repository(t);
  const files = readdirSync(new URL("../skills/tracker/references/trackers/", import.meta.url));
  mkdirSync(join(root, ".bdk"));
  writeFileSync(join(root, ".bdk", "config.yaml"), "tracker:\n  kind: none-of-them");
  // The message of a wrong kind lists the accepted ones.
  const { stdout } = bdk(root, ["settings", "get", "tracker"]);
  const accepted = new Set([...stdout.matchAll(/"([^"]+)"/g)].map(([, name]) => `${name}.md`));
  assert.deepEqual(accepted, new Set(files));
});

test("wrong usage exits with 2 and prints to stderr only", (t) => {
  const { root } = repository(t);
  const wrong = [[], ["note"], ["note", "list", "x"], ["note", "list", "--x"], ["settings", "get"]];
  for (const args of wrong) {
    const { status, stdout, stderr } = bdk(root, args);
    assert.equal(status, 2);
    assert.equal(stdout, "");
    assert.match(stderr, /^bdk: /);
  }
});
