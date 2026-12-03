# agent-home

Źródło prawdy do pracy z agentami w Claude Code: pluginy własne, przypięte pluginy zewnętrzne, instrukcje globalne i mapa repo. Repo jest publiczne; wpisy firmowe mapy repo leżą poza nim, w `~/.config/agent-home/`.

Pojęcia: [`CONTEXT.md`](CONTEXT.md). Decyzje: [`docs/adr/`](docs/adr/). Zakres i etapy: [`docs/PRD.md`](docs/PRD.md).

## Układ

```
.claude-plugin/marketplace.json   marketplace i lockfile pluginów zewnętrznych
src/plugins/<plugin>/skills/      pluginy własne; plugin jest prefiksem skilli
src/kits/<zestaw>/                zestawy: home (globalny) i kit-* (tematyczne)
src/global/                       instrukcje globalne (CLAUDE.md) i mapa repo (REPOS.md)
scripts/                          skrypty repo; wspólny kod w scripts/lib
docs/                             PRD, ADR-y, zadania w innych repo
```

Testy (`*.test.mjs`, `*.test.deno.mjs`) i ewaluacje (`evals/`) leżą przy skillu, którego dotyczą.

## Narzędzia

Wymagane: Node >= 22.18, pnpm >= 12, shellcheck, Claude Code. Deno tylko dla skilli ze skryptem `*.deno.mjs`.

Każda reguła ma jednego właściciela ([ADR 0006](docs/adr/0006-narzedzia-jakosci-i-granice-importow.md)); reguły z uzasadnieniem są w komentarzach konfiguracji.

| Narzędzie                | Za co odpowiada                                                         | Konfiguracja              | Polecenie                 |
| ------------------------ | ----------------------------------------------------------------------- | ------------------------- | ------------------------- |
| Biome                    | Format i lint w obrębie pliku (`*.mjs`, JSON, YAML, Markdown)           | `biome.jsonc`             | `pnpm check` / `pnpm fix` |
| dependency-cruiser       | Importy między plikami: skill, plugin, `scripts/lib`                    | `.dependency-cruiser.mjs` | `pnpm deps`               |
| `skill-check`            | Kształt i treść skilli własnych (`bdk-skill-kit`, przypięty do commita) | `skill-check.config.mjs`  | `pnpm skill-check`        |
| `claude plugin validate` | Marketplace i manifesty pluginów                                        | -                         | `pnpm validate`           |
| shellcheck               | Skrypty `*.sh`                                                          | -                         | pre-commit                |
| `node --test`            | Testy skryptów Node (`*.test.mjs`)                                      | -                         | `pnpm test`               |
| `deno test`              | Testy skryptów Deno (`*.test.deno.mjs`)                                 | -                         | `pnpm test:deno`          |

Skrypty w pluginach:

- bez zależności: Node, tylko moduły `node:`;
- z zależnością: Deno, plik `*.deno.mjs`, importy `npm:pakiet@dokładna-wersja`, shebang `#!/usr/bin/env -S deno run --no-config` z minimalnymi `--allow-*`.

`pnpm install` instaluje zależności i hook pre-commit (lefthook). Pre-commit uruchamia wszystkie powyższe na zmienionych plikach; ostrzeżenia blokują commit tak samo jak błędy.
