# Zadania w innych repozytoriach

Zmiany, których wymaga `agent-home`, ale które lądują poza tym repo. Każde robimy osobno.

## `dotfiles`

### Przełączenie na marketplace `agent-home`

Warunek startu spełniony: `claude plugin install home@agent-home` i `pnpm sync` działają na czystym `CLAUDE_CONFIG_DIR` (etap 1).

Robimy to jedną zmianą. Stary i nowy mechanizm nie mogą działać równolegle, bo `chezmoi apply` nadpisze symlink `~/.claude/CLAUDE.md` kopią.

Dodać:

- [ ] Klonowanie `agent-home` do `~/projects/agent-home`.
- [ ] Symlink `~/.claude/CLAUDE.md` do `~/projects/agent-home/src/global/CLAUDE.md`.
- [ ] Skrypt chezmoi: `claude plugin marketplace add ~/projects/agent-home` i `claude plugin install home@agent-home`. Sam wpis `enabledPlugins` nie wystarcza, bo nie doinstalowuje zależności zestawu (ADR 0003 i 0004).

Usunąć:

- [ ] `home/dot_claude/CLAUDE.md` (kopia instrukcji globalnych).
- [ ] `home/.chezmoiscripts/run_after_50-claude-skills.sh.tmpl` i `home/dot_agents/dot_skill-lock.json`.
- [ ] Pozostałe wpisy `enabledPlugins` i `extraKnownMarketplaces` z `modify_settings.json.tmpl`.
- [ ] Na maszynach ręcznie: stare wpisy z `~/.claude/settings.json` (merge w `jq` niczego nie kasuje), `~/.claude/skills/{herdr,lavish,nanobanana}` (`nanobanana` to zerwany symlink), `~/.agents/skills` (z `hf-cli`).
- [ ] Na maszynach ręcznie: `claude plugin uninstall` pluginów ze starych marketplace'ów (`bdk`, `claude-plugins-official`, `broniszewski`, `last30days-skill`, `addy-agent-skills`, `linkedin-skills`, `ui-ux-pro-max-skill`, `caveman`) i `claude plugin marketplace remove` dla każdego z nich; inaczej skille są w sesji dwa razy.

Zaktualizować:

- [ ] Regułę `.claude/rules/claude-config-sync.md`: lista pluginów żyje w `agent-home`, `dotfiles` instaluje tylko zestaw globalny; zakaz `claude plugin install` zawężony do tego jednego wyjątku.

### Instalacja `deno`

Warunek startu spełniony: `nanobanana` używa `remove_watermark.deno.mjs` (ADR 0006). Bez `deno` skill kończy się kodem 1.

- [ ] Pakiet `deno` w `packages.yaml`.

### Usunięcie `rtk`

- [ ] Pakiet i wpis `agent_hooks` w `packages.yaml`, hook dopisany do `retired.hooks`.
- [ ] Na maszynach ręcznie: `~/.claude/RTK.md`.

Import `@RTK.md` już zniknął: `src/global/CLAUDE.md` go nie ma.

## Konto Claude

- [ ] Wyłączyć synchronizację `mattpocock-skills` z konta (`~/.claude/plugins/synced/`), gdy plugin jest dostępny z marketplace'u `agent-home`.

## `bdk`

- [ ] Zmerge'ować PR broneq/bdk#447 (opcja `ignore` dla reguły `unused-files`). Po wydaniu `bdk-skill-kit` z tą opcją: w `agent-home` przesunąć przypięcie w `package.json` i włączyć `unused-files` z `ignore: ["evals/**", "**/*.test.mjs", "**/*.test.deno.mjs", "**/testdata/**"]`.
- [ ] Marketplace `bdk` na `main` wskazuje zarchiwizowane repo `broneq/bdk-skill-kit` i `broneq/git-identity`; `agent-home` bierze oba pluginy jako `git-subdir` z monorepo.
- [ ] git-identity jako jeden skill z podkomendami (wersja 1.0.0). Po wydaniu: przesunąć ref wpisu `git-identity` w `agent-home`.

## Porządki z inwentaryzacji (stary `agent-home`)

- [ ] `ai-tools`: usunąć `test-skill`.
- [ ] `bdx`: usunąć `agent-lint` i `skill-lint` (zastąpione przez `skill-check`).
- [ ] `ocean-recap-migration`: martwy fork `bdk`; usunąć skille albo całe repo.
- [ ] `life`: usunąć 3 komendy refleksji.
- [ ] `~/projects/tmp/agent-home`: zarchiwizować albo usunąć po przełączeniu `dotfiles`; cała treść jest już tutaj.
