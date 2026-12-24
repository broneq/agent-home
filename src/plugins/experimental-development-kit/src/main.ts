// The `bdk` command, put together from the domains.
import { hooksFacade } from "./domains/hooks/facade.ts";
import { noteFacade } from "./domains/note/facade.ts";
import { settingsFacade } from "./domains/settings/facade.ts";
import { runCli } from "./shared/cli/index.ts";

runCli(
  [...noteFacade.commands, ...hooksFacade.commands, ...settingsFacade.commands],
  process.argv.slice(2),
);
