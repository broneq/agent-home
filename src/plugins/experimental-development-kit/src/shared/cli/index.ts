// The frame of every command: routing, `--json`, help and exit codes (AGENTS.md, section CLI).
import { parseArgs } from "node:util";

export interface Output {
  /** Printed with `--json`. */
  readonly data: unknown;
  /** Printed without it; nothing is printed when it is empty. */
  readonly text: string;
}

export interface Command {
  /** Domain and verb, such as `note list`. */
  readonly name: string;
  readonly summary: string;
  readonly run: () => Output;
}

const EXIT = { usage: 2, environment: 3, internal: 4 } as const;

class UsageError extends Error {}

function usage(commands: readonly Command[]): string {
  const width = Math.max(...commands.map(({ name }) => name.length));
  const lines = commands.map(({ name, summary }) => `  bdk ${name.padEnd(width)}  ${summary}`);
  return ["Usage: bdk <command> [--json]", "", ...lines].join("\n");
}

function parse(args: readonly string[]) {
  try {
    return parseArgs({
      args: [...args],
      allowPositionals: true,
      options: { json: { type: "boolean" }, help: { type: "boolean" } },
    });
  } catch (error) {
    throw new UsageError(messageOf(error));
  }
}

function execute(commands: readonly Command[], args: readonly string[]): string {
  const { values, positionals } = parse(args);
  if (values.help === true) return usage(commands);
  const name = positionals.join(" ");
  const command = commands.find((each) => each.name === name);
  if (!command) throw new UsageError(`unknown command "${name}"\n\n${usage(commands)}`);
  const { data, text } = command.run();
  return values.json === true ? JSON.stringify(data) : text;
}

function exitCode(error: unknown): number {
  if (error instanceof UsageError) return EXIT.usage;
  // Errors of the operating system carry a code: no permission, no space.
  return error instanceof Error && "code" in error ? EXIT.environment : EXIT.internal;
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function runCli(commands: readonly Command[], args: readonly string[]): void {
  try {
    const output = execute(commands, args);
    if (output !== "") process.stdout.write(`${output}\n`);
  } catch (error) {
    process.stderr.write(`bdk: ${messageOf(error)}\n`);
    process.exitCode = exitCode(error);
  }
}
