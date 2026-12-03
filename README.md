# agent-home

Źródło prawdy do pracy z agentami w Claude Code: pluginy własne, przypięte pluginy zewnętrzne, instrukcje globalne i mapa repo. Repo jest publiczne; wpisy firmowe mapy repo leżą poza nim, w `~/.config/agent-home/`.

Pojęcia: [`CONTEXT.md`](CONTEXT.md). Decyzje: [`docs/adr/`](docs/adr/). Zakres i etapy: [`docs/PRD.md`](docs/PRD.md).

## Układ

```
.claude-plugin/marketplace.json   marketplace i lockfile pluginów zewnętrznych
src/plugins/<plugin>/skills/      pluginy własne; plugin jest prefiksem skilli
src/kits/<zestaw>/                zestawy: home (globalny) i kit-* (tematyczne)
src/global/                       instrukcje globalne (CLAUDE.md) i mapa repo (REPOS.md)
scripts/                          skrypty repo
docs/                             PRD, ADR-y, zadania w innych repo
```

Testy (`*.test.mjs`) i ewaluacje (`evals/`) leżą przy skillu, którego dotyczą.

## Narzędzia

Wymagane: Node >= 22.18, pnpm >= 12, shellcheck, Claude Code.

| Polecenie                 | Co robi                                                           |
| ------------------------- | ----------------------------------------------------------------- |
| `pnpm install`            | Instaluje zależności i hook pre-commit (lefthook)                 |
| `pnpm check` / `pnpm fix` | Biome: format i lint dla `*.mjs`, `*.json`, `*.md`                |
| `pnpm validate`           | `claude plugin validate`: marketplace i pluginy                   |
| `pnpm skill-check`        | Walidacja skilli własnych (`bdk-skill-kit`, przypięty do commita) |
| `pnpm test`               | `node --test` dla skryptów                                        |

Pre-commit uruchamia wszystkie powyższe oraz shellcheck na zmienionych plikach.
