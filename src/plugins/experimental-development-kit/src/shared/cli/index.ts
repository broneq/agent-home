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
  /** The name of the one argument the command needs; without it the command takes none. */
  readonly parameter?: string;
  readonly summary: string;
  /** `argument` is empty when the command has no parameter. */
  readonly run: (argument: string) => Output;
}

const EXIT = { usage: 2, environment: 3, internal: 4 } as const;

class UsageError extends Error {}

function signature({ name, parameter }: Command): string {
  return parameter === undefined ? name : `${name} <${parameter}>`;
}

function usage(commands: readonly Command[]): string {
  const width = Math.max(...commands.map((command) => signature(command).length));
  const lines = commands.map(
    (command) => `  bdk ${signature(command).padEnd(width)}  ${command.summary}`,
  );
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
  const [domain = "", verb = "", ...rest] = positionals;
  const command = commands.find(({ name }) => name === `${domain} ${verb}`);
  if (!command) {
    throw new UsageError(`unknown command "${positionals.join(" ")}"\n\n${usage(commands)}`);
  }
  if (rest.length !== (command.parameter === undefined ? 0 : 1)) {
    throw new UsageError(`usage: bdk ${signature(command)}`);
  }
  const { data, text } = command.run(rest[0] ?? "");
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
